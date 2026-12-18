# Session 7: signed QR tickets, background jobs (BullMQ), refunds that retry

## The flow
```
payment confirmed ─┬─> tickets created (same transaction as "paid")
                   └─> job added: "email tickets"  ──> worker ──> Mailpit / SMTP
organizer refunds / event cancelled ─> order "refund_pending" ─> job: "refund" ─> worker ─> Razorpay
                                                                         (fails? retry 30 s, 1 min, 2 min, ...)
```
The API never waits for email or Razorpay refunds. It saves the decision in Postgres, adds a job, and answers.

## Recall notes
- **One ticket per seat.** An order for 3 passes gives 3 tickets, so 3 people can enter separately. `UNIQUE (order_id, seat_number)` makes issuing twice harmless.
- **QR code = `TR1.<ticket id>.<event id>.<signature>`**, signed with **Ed25519** (public-key signature).
  - The server signs with the private key; anyone with the **public** key can check (`GET /tickets/public-key`).
  - A gate scanner gets only the public key, so it can check tickets offline (S8), and a stolen scanner can't make tickets.
  - With HMAC, checking needs the same secret that makes tickets. That's why we didn't use HMAC here.
  - Change one character of the code and the check fails.
- **Queue = a to-do list in Redis.** The API adds jobs (`queues.js`); a separate process (`worker.js`) does them. If the worker is down, jobs wait. Scale by running more workers.
- **Retries with exponential backoff:** 10 s, 20 s, 40 s... Waiting longer each time gives a broken service time to recover instead of hammering it.
- **Dead-letter list:** a job that fails every attempt is kept in BullMQ's "failed" list with its error, logged as ERROR, so someone can inspect and retry it.
- **Jobs are added after COMMIT.** Otherwise a fast worker could look for an order that isn't saved yet.
- **What if Redis is down when we add a job?** The add fails fast (`enableOfflineQueue: false`) and is logged; the request still succeeds. Every 5 minutes, `requeueStuckWork` finds paid orders without a ticket email and orders stuck in `refund_pending`, and adds them again. Postgres is the truth; Redis is just the to-do list.
- **Adding the same job twice is safe:** `jobId: refund-<orderId>` makes the second add a no-op, and every worker checks the order status before acting.
- **Event cancelled:** one transaction marks the event cancelled, ends holds, marks paid orders `refund_pending`, voids tickets. Then one refund job per order. Thousands of Razorpay calls can't run inside one request.
- **Bug closed:** a buyer still in checkout when the event is cancelled used to be able to pay and get "paid" for a cancelled event. Now the payment is refunded.
- **Seats left on the public page:** a separate 2-second cache. Even 10,000 page views per second cost the database one query every 2 seconds.

## Try it
```bash
docker compose up -d                 # now also starts Mailpit
cd api && npm run migrate
npm run dev                          # terminal 1: API
npm run worker                       # terminal 2: worker
# book + pay (fake checkout: POST /orders/:id/pay, then POST /orders/:id/fake-payment)
# open http://localhost:8026 : the ticket email with QR codes is there
```

## Break it
1. Stop the worker, pay for an order. The API still answers. Start the worker: the email goes out.
2. Set `SMTP_URL=smtp://localhost:9` (nothing listens there) for the worker and pay. Watch the retries in the log, then the "failed on its last try" error.
3. Copy a ticket's `code`, change one character, and check it with `readTicketCode` (see `helpers/ticketCodes.js`).
4. Remove `ON CONFLICT ... DO NOTHING` in `issueTickets`, then send the same payment webhook twice. What breaks? (Nothing, because `confirmPayment` returns `already_handled` first. Two layers again.)

## Interview questions
- Why move email and refunds to a queue instead of doing them in the request?
- HMAC vs public-key signatures: when do you need which? Why Ed25519 for tickets?
- What is exponential backoff? What is a dead-letter queue?
- How do you avoid sending the same email twice when jobs retry? (status check + `tickets_emailed_at` + jobId)
- The job was added, but the transaction rolled back. What happens? How do we prevent it? (add after COMMIT)
- Redis lost the job. How do you recover? (repair job that reads the truth from Postgres)

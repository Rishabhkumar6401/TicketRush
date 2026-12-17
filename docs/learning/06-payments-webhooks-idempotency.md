# Session 6: Razorpay payments, webhooks, idempotency, refunds

## The flow
```
POST /orders                      -> order "held" for 10 min (Session 5)
POST /orders/:id/pay              -> we create a Razorpay order for the exact amount
   browser opens Razorpay checkout, buyer pays
POST /orders/:id/verify-payment   -> browser sends the signature        \  either one marks
POST /webhooks/razorpay           -> Razorpay's server tells us directly  /  the order "paid"
```
Why both? The buyer may close the tab right after paying, so the browser never reports back. The webhook still arrives. And the webhook can be late, so the browser report makes the page fast.

## Recall notes
- **Never trust the browser for money.** The amount comes from our database. "Paid" is only accepted with a valid signature.
- **Payment signature:** HMAC-SHA256 of `order_id|payment_id` with our key secret. The browser can't make one without the secret.
- **Webhook signature:** HMAC-SHA256 of the **raw body** with the webhook secret. That's why `app.js` keeps `req.rawBody`: parsing and re-encoding JSON can change the bytes.
- **Constant-time compare (`timingSafeEqual`):** a normal `===` stops at the first wrong character, so timing leaks how much of a guess was right.
- **Webhooks repeat.** Razorpay retries until we answer 200, and sends both `payment.captured` and `order.paid`. We save each event id (`webhook_events`) and skip repeats. On top of that, `confirmPayment` is safe to run many times: a paid order stays paid.
- **Replay guard:** an old webhook sent again is a duplicate id (skipped), and its signature can't be changed without the secret. Even if replayed, it can't mark anything twice.
- **Browser and webhook at the same moment:** `SELECT ... FOR UPDATE` on the order makes the second one wait, then it sees "already paid".
- **Amount check on the webhook:** if Razorpay's amount doesn't match our order, we don't mark it paid, and we log an ERROR.
- **Late payment (the real-world edge case):** the money arrives after the hold expired and the seats were released.
  - Seats still free: take them again and mark paid.
  - Seats gone: mark `refund_pending`, then refund automatically.
- **Idempotency-Key header:** retries and double clicks on `POST /orders` get the first answer back (`Idempotent-Replayed: true`), not a second order. Same key + different body = 422. Still running = 409. A 5xx answer isn't saved, so a retry can try again.
- **No HTTP calls inside a transaction.** Razorpay calls happen before or after, never while holding a DB connection and locks.
- **Two "Pay" clicks reuse one Razorpay order:** `UPDATE ... WHERE razorpay_order_id IS NULL` saves only the first.
- **Refund states:** `paid` → `refund_pending` (we decided, seats released) → `refunded` (Razorpay accepted). If the Razorpay call fails, the order stays `refund_pending` for a retry (the retry queue comes in Session 7).

## Tested (fake mode)
| Case | Result |
|---|---|
| Same Idempotency-Key, 5 parallel requests | 1 order, others replayed or 409 |
| 5 parallel Pay clicks | 1 Razorpay order |
| Bad / other order's signature | 400 INVALID_SIGNATURE / ORDER_MISMATCH |
| Verify sent twice | still paid, no change |
| Webhook bad signature / wrong amount | 400 / not paid + ERROR log |
| Same webhook event twice, then `order.paid` | `duplicate`, `already_handled` |
| Late payment, seat taken | `late_payment_refund` → refunded, seats unchanged |
| Late payment, seat free | `late_payment_paid`, seat taken back |
| Staff refunds / owner refunds twice | 403 / 409 |
| Free ticket | paid at once, no Razorpay |

## Using real Razorpay test keys (when you have them)
1. Razorpay Dashboard → Test Mode → API Keys. Put them in `.env`:
   `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`.
2. Webhooks need a public URL. Run `cloudflared tunnel --url http://localhost:4000` and add `<that url>/webhooks/razorpay` in the dashboard (events: payment.captured, order.paid, refund.processed, refund.failed).
3. The checkout page comes with the frontend (Session 10). Until then, use `npm run simulate-payment`.

## Try it (fake mode, no keys needed)
```bash
# after booking an order and calling /pay, take the razorpay_order_id from the response
npm run simulate-payment -- order_fake_xxx 49900           # prints the body for /verify-payment
npm run simulate-payment -- order_fake_xxx 49900 webhook   # sends a signed webhook to :4000
```

## Break it
1. In `helpers/razorpay.js`, make `isValidWebhookSignature` return `true`. Send a webhook with any signature: you just gave everyone free tickets.
2. Remove `FOR UPDATE` from `confirmPayment`, then send verify-payment and the webhook at the same moment (two terminals). What can go wrong?
3. Remove the `webhook_events` insert and send the same webhook twice. Does anything break? (No: `confirmPayment` is idempotent too. Two layers of protection.)
4. Send `POST /orders` twice with the same `Idempotency-Key` and then without it. Count the orders.

## Interview questions
- How do you verify a Razorpay payment? Why HMAC, and why constant-time comparison?
- Why do you need webhooks if the browser already tells you?
- How do you handle duplicate webhooks? What's the difference between deduplication and idempotency?
- What is an idempotency key? What do you return for the same key with a different body?
- What happens if the payment succeeds after the hold expired?
- Why never call an external API inside a DB transaction?
- What if Razorpay is down when you refund? (Order stays refund_pending; retry with a queue.)

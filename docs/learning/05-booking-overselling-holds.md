# Session 5: booking, overselling, seat holds

## The result (your interview line)
5,000 buyers tried to book 500 seats at the same moment (k6, 500 at a time, 1 ticket each):

| Strategy | Booked | Oversold | p95 | Notes |
|---|---|---|---|---|
| naive | 5000 | **4500** | 879 ms | counter ended at 48 instead of 500 (lost updates) |
| row lock | 500 | 0 | 863 ms | |
| atomic update | 500 | 0 | 813 ms | the one we use |
| Redis lock | 500 | 0 | **2398 ms** | 116 buyers gave up waiting (BUSY) |

Run it yourself: `cd loadtest && ./run.sh 5000 500` (uses port 4001).
Numbers move by 10–20% between runs (one row_lock run hit 2059 ms p95, the next two 933 and 967 ms). Run 3 times and quote the middle one. The oversold numbers never change.

## Recall notes
- **Race condition:** two requests read the same value at the same time, both decide "1 seat left", both book.
- **Lost update:** both then write their own new count, so one write overwrites the other. That's why naive ended at 48, not 5000.
- **Why it happens in Node:** Node runs one thing at a time, but every `await` on the database lets other requests run in the gap between "read" and "write".
- **Fix 1, row lock (`SELECT ... FOR UPDATE`):** the row is locked until COMMIT; others wait. Correct, but everyone queues on one row.
- **Fix 2, atomic update:** `UPDATE ... SET reserved = reserved + 1 WHERE reserved + 1 <= capacity`. The check and the change happen in one statement, so there is no gap. 0 rows updated = sold out. Simplest and fastest.
- **Fix 3, Redis lock (`SET key token NX PX 5000`):** one request at a time across all servers. Slowest here, and if the work takes longer than the lock's TTL, two requests get in again. Release with a Lua script so you only delete YOUR lock.
- **CHECK constraint (`reserved <= capacity`):** the last safety net. Even buggy code can't push the count above capacity.
- **Seat hold:** booking creates an order with status `held` for 10 minutes. Payment (S6) makes it `paid`.
- **Expiry job:** every 30 s, one SQL statement marks expired holds and gives the seats back.
- **`FOR UPDATE SKIP LOCKED`:** two servers running the job take different rows instead of waiting on each other.
- **`WHERE status = 'held'`:** cancel and expiry can't both return the same seats. Only one of them moves the order out of `held`.
- **The price comes from our database**, never from the request body.
- **Seat hoarding (found in review):** one account could place 3 orders of 10 and hold 30 seats for free, again every 10 minutes. Fix: max 10 tickets per buyer per ticket type (held + paid), checked inside the booking transaction.
- **Why the buyer check is race-safe:** it runs after the ticket type row is locked, so a buyer's parallel requests wait in line and each sees the orders saved before it. Test: 10 parallel orders of 10 tickets from one buyer, 1 succeeded, 9 got BUYER_LIMIT, in every strategy.
- **Still open (S9):** one person with many accounts. That needs rate limits, phone/email checks and the waiting room.

## API added
| Method | Path | Who |
|---|---|---|
| POST | /orders | logged-in buyer (`{ ticket_type_id, quantity }`, max 10) |
| GET | /orders | my orders |
| GET | /orders/:orderId | my order only (others get 404) |
| POST | /orders/:orderId/cancel | my held order; seats go back |

## Files
- `services/seats.service.js`: the 4 strategies side by side. Read this one first.
- `services/orders.service.js`: create, list, get, cancel.
- `jobs/expireHolds.js`: the expiry job.
- `helpers/redisLock.js`: acquire and release a Redis lock.
- `loadtest/`: seed, k6 script, report, `run.sh`.

## Break it
1. Run `./run.sh 2000 100 naive` and look at `oversold` and `counter_wrong_by`.
2. In `reserveAtomic`, remove `AND reserved + $2 <= capacity` and run atomic. The CHECK constraint now stops it: what status code do buyers get?
3. Set `HOLD_SECONDS=20` in `.env`, book, wait, and watch the order turn `expired`.
4. In `redisLock.js`, set `ttlMs` to 1 and run `redis_lock`. Does it oversell now?
5. Move the buyer-limit check in `orders.service.js` to BEFORE `reserveSeats(...)` (outside the lock), then send 10 parallel orders from one buyer. How many get through?

## Interview questions
- How do you prevent overselling? Compare locking and atomic updates.
- What is a lost update?
- Optimistic vs pessimistic locking? (Pessimistic: lock first, like FOR UPDATE. Optimistic: check at write time, like `WHERE status = old`.)
- When would you use a Redis lock instead of a database lock? (Work across several systems, not just one row in one database.)
- What happens if the server crashes while holding a Redis lock? (TTL frees it.)
- How do you release seats from unpaid orders? Why SKIP LOCKED?
- How do you stop one buyer from holding every seat? Why must that check run inside the lock?
- Why did p95 stay about the same for row lock and atomic here? (The pool of 10 DB connections is the real queue.)

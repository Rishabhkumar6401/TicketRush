# Step 1: Docker, connection pool, health check, graceful shutdown

## 1. The idea (2 minutes)

**Docker Compose:** "Start Postgres and Redis for me in boxes, with these ports and this storage."
- `5433:5432` = *your laptop's* door 5433 leads to the box's door 5432.
- `volumes: pgdata` = data lives outside the box, so it survives a restart.

**Connection pool:** "Keep 10 phone lines to Postgres open. Lend me one per query, take it back after."
- Opening a new database connection is slow (handshake, login). A pool reuses them.
- If all 10 are busy, the next query **waits** (up to 5 s here, then errors).

**Health check:** "Tell me if you're alive AND can reach your database and Redis."
- 200 = all good. 503 = "I'm running but something I need is down."
- Load balancers and Docker use this to decide whether to send you traffic.

**Graceful shutdown:** "When someone asks you to stop, finish what you're doing first."
- `SIGTERM` = polite "please stop" (sent by Docker, PM2, Kubernetes on deploy).
- We: stop taking new requests, let running ones finish, close the pool and Redis, then exit.
- Without it, a deploy cuts requests in half: a payment could be taken but never saved.

## 2. What each file does

| File | Job |
|---|---|
| `docker-compose.yml` | Starts Postgres (5433) and Redis (6380) |
| `api/src/config.js` | Reads `.env`, crashes early if something is missing |
| `api/src/db.js` | The Postgres pool (max 10) |
| `api/src/redis.js` | One shared Redis client |
| `api/src/controllers/health.controller.js` | `GET /health`, checks both in parallel with a 2 s timeout |
| `api/src/app.js` | Builds Express: JSON body, routes, 404, error handler |
| `api/src/server.js` | Starts listening; graceful shutdown on SIGTERM/SIGINT |

## 3. Run it

```bash
cd ~/Downloads/ticketrush
docker compose up -d
cd api && npm run dev
curl localhost:4000/health
```

## 4. Break it on purpose (do these, watch what happens)

1. **Database down:** `docker stop ticketrush-postgres`, then `curl localhost:4000/health`. Expect 503, and the app keeps running. Then `docker start ticketrush-postgres` and curl again.
2. **Pool exhausted:** in `db.js` set `max: 1`. Add a test route that runs `SELECT pg_sleep(3)`, call it twice at the same time, and call `/health` while they run. Why does `/health` wait?
3. **No error handler on the pool:** comment out `pool.on("error", ...)`, stop Postgres while the API runs, and see if the app crashes.
4. **Shutdown:** start the API, then press Ctrl+C. Read the log lines. Now remove `server.close(...)` and call `process.exit(0)` directly. What would happen to a request that was halfway done?
5. **Missing env:** remove `REDIS_URL` from `.env` and start. Why is crashing at startup better than crashing later?

Undo your changes after each one.

## 5. Explain it back (answer in 2–3 lines each)

1. Why do we use a connection pool instead of one connection per request?
2. What's the difference between HTTP 200 and 503 in our health check?
3. What does the API do when it receives SIGTERM, step by step?
4. Why do the Postgres and Redis checks run with `Promise.all`?

## 6. Interview questions this step covers

- What is a connection pool, and what happens when it's full?
- Liveness vs readiness checks: what's the difference? (Liveness = "is the process alive?", readiness = "can it serve traffic right now?". Our `/health` is closer to readiness.)
- What is graceful shutdown, and why does it matter during deploys?
- SIGTERM vs SIGKILL? (SIGTERM can be caught and handled; SIGKILL kills immediately and can't be caught.)
- Docker image vs container? Port mapping? Volumes?
- Why does Express know `(err, req, res, next)` is an error handler? (It has 4 parameters.)

# Decisions

| Date | Decision | Why |
|---|---|---|
| 2026-12-15 | Name: TicketRush (working name) | Placeholder; pick the real brand before going public |
| 2026-12-15 | Plain JavaScript, CommonJS (`require`) | Most comfortable; same style as day job |
| 2026-12-15 | Express 5 for the API | Familiar; focus on concepts, not a new framework. Express 5 forwards errors from async handlers automatically |
| 2026-12-15 | Next.js frontend as a separate app (`web/`) calling the API | Rishabh chose Next.js; kept separate so the backend stays independent and testable |
| 2026-12-15 | PostgreSQL 17 with raw SQL (`pg`), no ORM | Market asks for Postgres; raw SQL teaches locking/transactions properly; resume already has Sequelize |
| 2026-12-15 | Redis 7 for cache, locks, rate limits; BullMQ for queues later | Most common Node queue; covers resume gap |
| 2026-12-15 | Self-hosted payments: each organizer uses their own Razorpay keys | Platform never holds money, no payment-aggregator licence needed |
| 2026-12-15 | Local ports: API 4000, web 3100, Postgres 5433, Redis 6380 | 3000/5173/3306/6379 are used by YourGPT apps on this machine |
| 2026-12-15 | Start as a demo, real users later | No first event lined up yet |
| 2026-12-17 | Own small migration runner (plain SQL files, checksum, advisory lock), no migration library | To learn how migrations work; small enough to own |
| 2026-12-17 | UUID primary keys (`gen_random_uuid()`) | Unguessable IDs in URLs; can be generated anywhere |
| 2026-12-17 | zod for validation, pino for logs, request id on every request | Common in Node jobs; structured logs are searchable |
| 2026-12-17 | Roles: owner, staff, scanner | From the roadmap; scanner = gate staff who can only check people in |
| 2026-12-17 | Merge steps into 11 sessions to move faster | Rishabh has limited time |
| 2026-12-17 | Upgraded zod 3 to 4 | zod 3 had a high-severity memory issue (GHSA-mrhx-c7xc-m3w5) |
| 2026-12-17 | Native bcrypt (cost 12), not bcryptjs | Runs on libuv's thread pool, doesn't block the event loop; ~200 ms per hash |
| 2026-12-17 | Access JWT 15 min in header; refresh token 30 days in httpOnly cookie (path /auth, SameSite=Lax), stored hashed, rotated, reuse detection per login family | Standard secure pattern; a stolen access token dies fast, a stolen refresh token is detected |
| 2026-12-17 | Non-members get 404 for an org, members without the role get 403 | Don't reveal which orgs exist |
| 2026-12-17 | Adding a member needs an existing account (email invites later) | Keep S3 small |
| 2026-12-17 | 10 s grace window for refresh rotation: a token rotated <10 s ago returns 401 `REFRESH_RACE` (no family kill, cookie kept) | Review found two tabs refreshing at once logged the real user out. Trade-off: a replay inside 10 s isn't flagged as theft (it still gets no token) |
| 2026-12-17 | Frontend (S10) must run only one refresh at a time and retry once on `REFRESH_RACE` | Completes the two-tab fix |
| 2026-12-17 | Event status: draft → published/cancelled, published → cancelled; publishing needs a ticket type and a future start | Simple, safe lifecycle |
| 2026-12-17 | Public pages show only published events, cached in Redis for 60 s, cleared on every edit | Fast public pages; TTL limits stale data if a clear is missed |
| 2026-12-17 | Cache never blocks reads: no offline queue, 150 ms read limit, then Postgres | Redis outage made the first request take 2.5 s; now 24 ms |
| 2026-12-17 | Ticket types can be deleted only while the event is a draft | Nothing can have been sold yet |
| 2026-12-17 | Code layers: routes, controllers, services (rules + SQL), validators, middlewares, helpers. No separate queries layer | Controllers handle HTTP; services hold logic so webhooks and workers can reuse it. A queries layer only added a hop: each query is used in one place |
| 2026-12-17 | Access checks as named middlewares in the route (`[auth, canEditOrg]`); input checks with `validateInput()` inside controllers | One look at a routes file shows who can call what; controllers read top to bottom |
| 2026-12-17 | A bad `orgId` (not a UUID) now returns 404 ORG_NOT_FOUND instead of 400 | The access check runs before input checks, and an invalid id is simply an org that doesn't exist |
| 2026-12-17 | Pitch the project around "the rush" (demand far bigger than supply), not "ticketing for small events" | Ticketing apps are common; handling a spike without overselling, double charging or touts is the hard, interesting part |
| 2026-12-17 | k6 load test starts in S5, not only at the end; fairness layer added to S9 | Real numbers early; fairness answers the tout problem |
| 2026-12-17 | Seats taken are a `reserved` counter on ticket_types, with CHECK (0 <= reserved <= capacity) | One row to update atomically; the CHECK is a safety net against bugs |
| 2026-12-17 | Default booking strategy: atomic conditional UPDATE | Load test: 0 oversold, lowest p95 (813 ms vs 863 row lock, 2398 Redis lock), simplest code |
| 2026-12-17 | Keep all 4 strategies in code, picked by BOOKING_STRATEGY | The comparison can be re-run any time |
| 2026-12-17 | Booking needs login; max 10 tickets per order | Each order belongs to a buyer (needed for payments and fairness) |
| 2026-12-17 | Seats held 10 min; a job releases expired holds every 30 s with FOR UPDATE SKIP LOCKED | Unpaid orders give seats back; safe with several servers. Seats can stay taken up to 30 s after expiry |
| 2026-12-17 | Max 10 tickets per buyer per ticket type (held + paid), checked inside the booking lock/transaction | Review found one account could hold every seat for free, renewing every 10 min. Many accounts per person is handled in S9 |
| 2026-12-17 | One set of Razorpay keys per install, from .env | Self-hosted: each organizer runs their own install with their own keys, so the platform never holds money |
| 2026-12-17 | Fake payment mode when no keys (development only; production refuses to start without keys) | Build and test the whole flow before having keys |
| 2026-12-17 | Both browser verification and webhook can mark an order paid; confirmPayment is idempotent and locks the order row | Buyer may close the tab; webhook may be late |
| 2026-12-17 | Webhook events deduplicated by event id; on processing error the id is removed so Razorpay's retry runs again | Skip repeats without losing events |
| 2026-12-17 | Late payment: re-take seats if free, else refund automatically | Money for a released hold must never be kept without a ticket |
| 2026-12-17 | Idempotency-Key on POST /orders, stored in Postgres for 24 h; same key + different body = 422 | Retries and double clicks don't create second orders |
| 2026-12-17 | Only owners can refund; refunds put seats back on sale | Money decisions stay with owners |
| 2026-12-18 | Public demo on one free Oracle Cloud VM with Docker Compose (Postgres, Redis, API, Caddy), not AWS | New AWS accounts get a 6-month free plan and are then suspended; Render's free Postgres is deleted after 30 days and its API sleeps. A VM never sleeps, has no Redis command limits, and teaches real deployment |
| 2026-12-18 | Caddy as the reverse proxy, free domain from DuckDNS | Gets and renews HTTPS certificates by itself, 4-line config |
| 2026-12-18 | Deploy right after S7 instead of S11 | A live link is needed on the resume as soon as the project is resume-ready |
| 2026-12-18 | API container runs migrations on start, then `exec node` | Deploy = `docker compose up -d --build`; the advisory lock keeps it safe; exec makes graceful shutdown work |
| 2026-12-18 | Demo data via `seed-demo.js` using the real services; nightly `--reset`, allowed only with DEMO_MODE=true | Visitors break the demo; the guard stops a reset from wiping a real install |
| 2026-12-18 | Demo uses Razorpay Test Mode keys; fake mode stays development only | Visitors can try the real checkout with test cards, no real money |
| 2026-12-18 | One ticket row per seat, issued in the same transaction that marks the order paid | 3 passes = 3 people who can enter separately; never "paid" without tickets |
| 2026-12-18 | QR codes signed with Ed25519, not HMAC | Gate scanners can check offline with only the public key; a stolen scanner can't forge tickets |
| 2026-12-18 | BullMQ 5.76.x (not 6) with ioredis 5, separate worker process | v6 just changed its connection layer; 5.77+ adds a peer dependency on node-redis 5 while we use node-redis 4. semver forced to 7.8.6 (ReDoS fix) |
| 2026-12-18 | Refunds and ticket emails always go through the queue; a repair job re-adds stuck work every 5 min | Retries with backoff when Razorpay or SMTP fail; Postgres stays the source of truth if Redis loses a job |
| 2026-12-18 | Cancelling an event refunds every paid order (background jobs) and cancels holds | Organizer can't forget refunds; bulk Razorpay calls can't block a request |
| 2026-12-18 | Mailpit catches email locally (SMTP 1026, inbox 8026) | Test real emails with QR images without sending anything |
| 2026-12-18 | Public event page shows seats left from a 2-second cache | Buyers see live scarcity; the DB is asked at most once every 2 s per event |
| 2026-12-18 | `POST /orders/:id/fake-payment` exists only in fake mode | The web app's test checkout works locally without Razorpay keys; returns 404 when keys are set |
| 2026-12-18 | Web app built right after S7 (before S8/S9) | A recruiter needs to click through a working app, not JSON |
| 2026-12-18 | "Box office" visual identity: paper, ink, one signal orange, poster type (Big Shoulders), mono labels (IBM Plex Mono), ticket shapes and stamps | Research on "AI-looking" sites: purple gradients, glass, Inter and centered-hero-plus-three-cards are the common tells; an event product can borrow from real tickets and gig posters instead |
| 2026-12-18 | Landing page centres on a scroll-driven walkthrough of one pass drop, each scene animating a real mechanism | Shows how the system works (cache, atomic update, holds, payments, signatures, refunds), which is what the project is about |
| 2026-12-18 | Browser talks only to the web app; Next.js rewrites /api/* and /auth/* to the API | The refresh cookie (path /auth) stays same-site; no CORS setup |
| 2026-12-18 | Access token kept in memory only; one shared refresh request at a time | Scripts can't read it from localStorage; refresh tokens work once, so parallel refreshes would log the user out |
| 2026-12-18 | Optional `cover_image_url` on events (https link or a built-in image); without one, a generated poster from the slug | Events look real without building file uploads yet |
| 2026-12-18 | Demo seed adds ~2 weeks of past sales from 80 demo buyers | The dashboard needs real-looking numbers and charts |
| 2026-12-18 | Production: web, API, worker, Postgres, Redis, Mailpit and Caddy on one server; Caddy sends /webhooks/* straight to the API; TRUST_PROXY=2 | One link for everything; webhook bodies reach the API untouched |
| 2026-12-18 | First live demo: laptop + Cloudflare quick tunnel behind a Pages Function proxy at ticketrush.pages.dev | Free and live in minutes with a link that never changes (the Cloudflare account has no domain for a named tunnel); an offline page with screenshots covers the hours the laptop is off. Move to a server later without changing the link |
| 2026-12-18 | DEMO_MODE=true allows production to run without Razorpay keys, using the test payment sheet | The live demo works before a Razorpay account exists; a real install without keys still refuses to start |

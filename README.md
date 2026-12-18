# TicketRush (working name)

Open-source ticketing backend built for the rush: the moment demand is far bigger than supply.

Think of a fest pass drop where 20,000 students try to book 500 passes in the same minute. TicketRush is designed to:
- **never oversell:** 500 seats means 500 tickets, even under heavy concurrent load
- **never charge twice:** retries, double clicks and duplicate payment webhooks are all safe
- **stay up during the spike:** waiting room, rate limits and caching keep the database alive
- **be fair to real buyers:** per-buyer limits and bot protection, so touts can't grab everything

### Load test: 5,000 simulated buyers, 500 seats (k6)
| How seats are reserved | Booked | Oversold | p95 |
|---|---|---|---|
| Naive (read, check, write) | 5000 | **4500** | 879 ms |
| Row lock (`SELECT ... FOR UPDATE`) | 500 | 0 | 863 ms |
| Atomic conditional `UPDATE` (used) | 500 | 0 | 813 ms |
| Redis lock | 500 | 0 | 2398 ms (116 gave up) |

Run it: `cd loadtest && ./run.sh 5000 500`. More results will be added as payments and the waiting room are built.

Around that core, organizers (colleges, fests, meetups, hackathons) create events, sell tickets with UPI/Razorpay, send QR tickets by email/WhatsApp, and check people in at the gate, even with bad network.

## Why it exists
- Open-source ticketing tools exist (Hi.Events, pretix), but they're PHP/Python and not built around Indian needs: UPI, WhatsApp tickets, college fests with many events and team registrations, gates with poor signal.
- Self-hosted: each organizer uses **their own Razorpay keys**, so the platform never holds anyone's money.

## Stack
| Part | Choice |
|---|---|
| API | Node.js 22, Express 5, plain JavaScript (CommonJS) |
| Database | PostgreSQL 17 (raw SQL with `pg`) |
| Cache, locks, queues | Redis 7 (+ BullMQ later) |
| Frontend | Next.js 16 (`web/`), Tailwind CSS 4, Motion |
| Background jobs | BullMQ worker (`api/src/worker.js`): ticket emails, refunds |
| Local infra | Docker Compose |

## Run locally
```bash
cp .env.example .env
docker compose up -d          # Postgres on 5433, Redis on 6380
cd api && npm install && npm run migrate && npm run dev
npm run worker                # second terminal: emails and refunds (inbox: localhost:8026)
cd ../web && npm install && npm run dev   # third terminal: the web app on localhost:3100
curl localhost:4000/health
npm run seed-demo             # optional: demo org, events and logins
```
Ports are chosen so they don't clash with other apps on this machine (3000, 5173, 3306, 6379 are taken).

## Live demo
Coming soon. Demo logins (password `rush-demo-2027`): `organizer@example.com`, `staff@example.com`, `buyer@example.com`. Data resets every night. How it's hosted: [docs/DEPLOY.md](docs/DEPLOY.md).

## Web app (`web/`)
| Page | What it shows |
|---|---|
| `/` | Landing page with a scroll-driven walkthrough of one pass drop (cache, atomic booking, holds, payment, signed ticket, gate, refunds) |
| `/o/<org>` and `/o/<org>/<event>` | Public event pages with live seats left and booking |
| `/checkout/<order>` | 10-minute hold timer, Razorpay checkout (a test sheet when running without keys) |
| `/tickets` | Your signed QR tickets and orders |
| `/dashboard` | Organizer dashboard: sales chart, events, ticket types, orders and refunds, team roles |

## Code layout (`api/src`)
A request goes: route, then middlewares, then controller, then service.

| Folder | What goes there |
|---|---|
| `routes/` | One line per endpoint: URL, access check, controller function |
| `middlewares/` | `auth` (logged in?), `isOrgMember` / `canEditOrg` / `isOrgOwner` (role in this org), error handler |
| `controllers/` | Read the request, `validateInput()`, call a service, send the response |
| `services/` | Business rules and their SQL (who can publish, last owner, refresh token rotation). Also called by webhooks and workers later |
| `validators/` | zod schemas for request bodies and URL params |
| `jobs/` | Timed jobs (releasing expired seat holds, re-adding stuck work) |
| `queues.js`, `worker.js`, `workers/` | Background jobs (BullMQ): the API adds them, the worker process runs them (emails, refunds) |
| `emails/` | Email templates (tickets with QR codes, refunds) |
| `helpers/` | Small shared tools: errors, cache, tokens, validateInput, Redis lock |

## Docs
- [ROADMAP.md](ROADMAP.md): phases and steps
- [docs/DECISIONS.md](docs/DECISIONS.md): what we chose and why
- [docs/DEPLOY.md](docs/DEPLOY.md): free deployment (one server, Docker Compose, HTTPS)
- [docs/learning/](docs/learning/): one note per step (concept, what to break, interview questions)

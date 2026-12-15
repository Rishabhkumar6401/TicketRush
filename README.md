# TicketRush (working name)

Open-source, India-first event ticketing and check-in, built in Node.js.

Organizers (colleges, fests, meetups, hackathons, small venues) create events, sell tickets with UPI/Razorpay, send QR tickets by email/WhatsApp, and check people in at the gate, even with bad network. Buyers get a simple, fast checkout that survives a rush of people.

## Why it exists
- Open-source ticketing tools exist (Hi.Events, pretix), but they're PHP/Python and not built around Indian needs: UPI, WhatsApp tickets, college fests with many events and team registrations, gates with poor signal.
- Self-hosted: each organizer uses **their own Razorpay keys**, so the platform never holds anyone's money.

## Stack
| Part | Choice |
|---|---|
| API | Node.js 22, Express 5, plain JavaScript (CommonJS) |
| Database | PostgreSQL 17 (raw SQL with `pg`) |
| Cache, locks, queues | Redis 7 (+ BullMQ later) |
| Frontend | Next.js (separate app in `web/`, talks to the API) |
| Local infra | Docker Compose |

## Run locally
```bash
cp .env.example .env
docker compose up -d          # Postgres on 5433, Redis on 6380
cd api && npm install && npm run dev
curl localhost:4000/health
```
Ports are chosen so they don't clash with other apps on this machine (3000, 5173, 3306, 6379 are taken).

## Docs
- [ROADMAP.md](ROADMAP.md): phases and steps
- [docs/DECISIONS.md](docs/DECISIONS.md): what we chose and why
- [docs/learning/](docs/learning/): one note per step (concept, what to break, interview questions)

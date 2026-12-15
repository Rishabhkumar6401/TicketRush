# Decisions

| Date | Decision | Why | Decided by |
|---|---|---|---|
| 2026-12-15 | Name: TicketRush (working name) | Placeholder; pick the real brand before going public | Rishabh |
| 2026-12-15 | Plain JavaScript, CommonJS (`require`) | Most comfortable; same style as day job | Rishabh |
| 2026-12-15 | Express 5 for the API | Familiar; focus on concepts, not a new framework. Express 5 forwards errors from async handlers automatically | Rishabh |
| 2026-12-15 | Next.js frontend as a separate app (`web/`) calling the API | Rishabh chose Next.js; kept separate so the backend stays independent and testable | Rishabh |
| 2026-12-15 | PostgreSQL 17 with raw SQL (`pg`), no ORM | Market asks for Postgres; raw SQL teaches locking/transactions properly; resume already has Sequelize | Claude (proposed) |
| 2026-12-15 | Redis 7 for cache, locks, rate limits; BullMQ for queues later | Most common Node queue; covers resume gap | Claude (proposed) |
| 2026-12-15 | Self-hosted payments: each organizer uses their own Razorpay keys | Platform never holds money, no payment-aggregator licence needed | Claude (proposed) |
| 2026-12-15 | Local ports: API 4000, web 3100, Postgres 5433, Redis 6380 | 3000/5173/3306/6379 are used by YourGPT apps on this machine | Claude |
| 2026-12-15 | Start as a demo, real users later | No first event lined up yet | Rishabh |

Values Claude picked (pool size 10, shutdown timeout 10 s, etc.) are marked in code comments and can be changed.

# Roadmap

## Fast plan: 11 sessions (about 3–4 hours each)
| Session | Steps | What you get | Status |
|---|---|---|---|
| S1 | 1 | Docker, Express, health, graceful shutdown | ✅ |
| S2 | 2–3 | Migrations, first tables, errors, validation, logs | ✅ |
| S3 | 4–5 | Sign-up/login (JWT), organizations, roles | ✅ |
| S4 | 6–7 | Events, ticket types, public pages + Redis cache | ✅ |
| S5 | 8–10 | **Booking core:** k6 load test shows overselling, 3 fixes compared with numbers, seat holds | ✅ |
| S6 | 11–13 | **Payments:** Razorpay, HMAC, webhooks, idempotency, refunds | ✅ |
| S7 | 14–15 | Signed QR tickets (Ed25519), email + refund queues (BullMQ), bulk refund on cancel | ✅ |
| Deploy | | Free public demo: Oracle VM + Docker Compose + Caddy HTTPS, demo data with nightly reset ([docs/DEPLOY.md](docs/DEPLOY.md)). Kit built and tested locally; going live waits for the Oracle account | 🟡 |
| S8 | 16–17 | Gate check-in, offline sync | ⬜ |
| S9 | 18–20 | Waiting room (WebSockets), rate limiter, fairness (per-buyer limits, anti-bot) | ⬜ |
| S10 | 20–21 | Next.js: landing walkthrough, buyer pages, checkout, my tickets, organizer dashboard (built right after S7 for the live demo) | ✅ |
| S11 | 22–24 | Tests + CI (auto-deploy to the demo server), logs/metrics, load test, open-source | ⬜ |

**Resume-ready after S7** (booking, payments and tickets work end to end). At about 8–10 hours a week, that's roughly 3 weeks; everything is done in about 5 weeks.

## Detailed steps
Each step is about 1 hour: **learn the concept → the code is written → you run it → you break it on purpose → you explain it back → interview questions go in `docs/learning/`.**

Status: ⬜ not started · 🟡 in progress · ✅ done

## Phase 0: Foundation
| # | Step | Skill it teaches | Status |
|---|---|---|---|
| 1 | Docker Compose (Postgres + Redis), Express app, `/health` | Docker, connection pools, health checks, graceful shutdown | ✅ |
| 2 | Migration runner + first tables | SQL migrations, schema design | ✅ |
| 3 | Error handling, validation, logging | Express middleware, request lifecycle | ✅ |

## Phase 1: Accounts and organizations
| # | Step | Skill it teaches | Status |
|---|---|---|---|
| 4 | Sign-up / login, bcrypt, JWT access + refresh tokens | Authentication | ✅ |
| 5 | Organizations + roles (owner, staff, gate scanner) | Authorization, RBAC, multi-tenancy | ✅ |

## Phase 2: Events and tickets
| # | Step | Skill it teaches | Status |
|---|---|---|---|
| 6 | Events, ticket types, prices, limits | Data modelling, transactions | ✅ |
| 7 | Public event pages API + caching | Redis caching, cache invalidation | ✅ |

## Phase 3: Booking core (the heart)
| # | Step | Skill it teaches | Status |
|---|---|---|---|
| 8 | Naive booking, then a k6 load test (thousands of buyers, 100 seats) shows overselling | Race conditions, load testing | ✅ |
| 9 | Fix it 3 ways (row lock, atomic update, Redis lock) and compare oversold count, p95 latency, errors | Locking, isolation levels | ✅ |
| 10 | Seat holds that expire after 10 minutes | TTL, background jobs | ✅ |

## Phase 4: Payments
| # | Step | Skill it teaches | Status |
|---|---|---|---|
| 11 | Razorpay orders (test mode) + signature check | Payments, HMAC | ✅ |
| 12 | Webhooks, replay guard, idempotency keys | Idempotency | ✅ |
| 13 | Refunds and cancellations (late payments auto-refund; bulk refund on event cancel and refund retries move to S7's queue) | State machines | ✅ |

## Phase 5: Tickets and delivery
| # | Step | Skill it teaches | Status |
|---|---|---|---|
| 14 | Signed QR tickets | Public-key signatures (Ed25519) vs HMAC | ✅ |
| 15 | Email tickets via BullMQ worker, retries, dead-letter queue; refund retries; bulk refund on event cancel | Queues, workers | ✅ |

## Phase 6: Gate check-in
| # | Step | Skill it teaches | Status |
|---|---|---|---|
| 16 | Scanner app + check-in API | Real-time updates | ⬜ |
| 17 | Offline check-in with sync and duplicate-scan handling | Offline sync, conflict resolution | ⬜ |

## Phase 7: Rush mode
| # | Step | Skill it teaches | Status |
|---|---|---|---|
| 18 | Waiting room with live queue position | Redis sorted sets, WebSockets | ⬜ |
| 19 | Rate limiter (token bucket) per account and per IP | Rate limiting | ⬜ |
| 20 | Fairness: max tickets per buyer (basic per-ticket-type limit done in S5), one active hold per buyer, tickets carry the buyer's name | Abuse prevention, DB constraints | ⬜ |

## Phase 8: Frontend (Next.js)
| # | Step | Skill it teaches | Status |
|---|---|---|---|
| 20 | Organizer dashboard: events, sales, attendees | Next.js app talking to the API | ✅ |
| 21 | Buyer pages: event page, checkout, my tickets | | ✅ |

## Phase 9: Quality and launch
| # | Step | Skill it teaches | Status |
|---|---|---|---|
| 22 | Jest + supertest tests, GitHub Actions CI | Testing, CI/CD | ⬜ |
| 23 | Logs, metrics, alerts | Observability | ⬜ |
| 24 | Full k6 load test report (whole checkout flow) + deploy + open-source release | Performance, deployment | ⬜ |

The frontend can start earlier if you want to see things on screen; backend steps come first by default.

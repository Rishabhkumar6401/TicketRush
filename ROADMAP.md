# Roadmap

Each step is about 1 hour: **learn the concept → Claude writes the code → you run it → you break it on purpose → you explain it back → interview questions go in `docs/learning/`.**

Status: ⬜ not started · 🟡 in progress · ✅ done

## Phase 0: Foundation
| # | Step | Skill it teaches | Status |
|---|---|---|---|
| 1 | Docker Compose (Postgres + Redis), Express app, `/health` | Docker, connection pools, health checks, graceful shutdown | 🟡 |
| 2 | Migration runner + first tables | SQL migrations, schema design | ⬜ |
| 3 | Error handling, validation, logging | Express middleware, request lifecycle | ⬜ |

## Phase 1: Accounts and organizations
| # | Step | Skill it teaches | Status |
|---|---|---|---|
| 4 | Sign-up / login, bcrypt, JWT access + refresh tokens | Authentication | ⬜ |
| 5 | Organizations + roles (owner, staff, gate scanner) | Authorization, RBAC, multi-tenancy | ⬜ |

## Phase 2: Events and tickets
| # | Step | Skill it teaches | Status |
|---|---|---|---|
| 6 | Events, ticket types, prices, limits | Data modelling, transactions | ⬜ |
| 7 | Public event pages API + caching | Redis caching, cache invalidation | ⬜ |

## Phase 3: Booking core (the heart)
| # | Step | Skill it teaches | Status |
|---|---|---|---|
| 8 | Naive booking → load test shows overselling | Race conditions | ⬜ |
| 9 | Fix it 3 ways (row lock, atomic update, Redis lock) and compare | Locking, isolation levels | ⬜ |
| 10 | Seat holds that expire after 10 minutes | TTL, background jobs | ⬜ |

## Phase 4: Payments
| # | Step | Skill it teaches | Status |
|---|---|---|---|
| 11 | Razorpay orders (test mode) + signature check | Payments, HMAC | ⬜ |
| 12 | Webhooks, replay guard, idempotency keys | Idempotency | ⬜ |
| 13 | Refunds and cancellations | State machines | ⬜ |

## Phase 5: Tickets and delivery
| # | Step | Skill it teaches | Status |
|---|---|---|---|
| 14 | Signed QR tickets | HMAC signatures | ⬜ |
| 15 | Email tickets via BullMQ worker, retries, dead-letter queue | Queues, workers | ⬜ |

## Phase 6: Gate check-in
| # | Step | Skill it teaches | Status |
|---|---|---|---|
| 16 | Scanner app + check-in API | Real-time updates | ⬜ |
| 17 | Offline check-in with sync and duplicate-scan handling | Offline sync, conflict resolution | ⬜ |

## Phase 7: Rush mode
| # | Step | Skill it teaches | Status |
|---|---|---|---|
| 18 | Waiting room with live queue position | Redis sorted sets, WebSockets | ⬜ |
| 19 | Rate limiter (token bucket) | Rate limiting | ⬜ |

## Phase 8: Frontend (Next.js)
| # | Step | Skill it teaches | Status |
|---|---|---|---|
| 20 | Organizer dashboard: events, sales, attendees | Next.js app talking to the API | ⬜ |
| 21 | Buyer pages: event page, checkout, my tickets | | ⬜ |

## Phase 9: Quality and launch
| # | Step | Skill it teaches | Status |
|---|---|---|---|
| 22 | Jest + supertest tests, GitHub Actions CI | Testing, CI/CD | ⬜ |
| 23 | Logs, metrics, alerts | Observability | ⬜ |
| 24 | k6 load test report + deploy + open-source release | Performance, deployment | ⬜ |

The frontend can start earlier if you want to see things on screen; backend steps come first by default.

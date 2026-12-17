# Steps 2–3: migrations, first tables, errors, validation, logging

## Recall notes
- **Migration:** a numbered SQL file that changes the DB structure. Run in order, once each, so every DB ends up identical.
- **schema_migrations:** the table that remembers which files already ran. The runner skips those.
- **Checksum guard:** if an already-applied file is edited, the runner refuses. Fix = add a NEW migration, never edit an old one.
- **Transaction per migration:** Postgres can roll back `CREATE TABLE`, so a broken migration leaves nothing half-done. (MySQL can't do this.)
- **Advisory lock:** "only one migrator at a time", even if 3 servers start together.
- **UUID ids:** IDs can't be guessed (`/events/1`, `/events/2`...), which stops ID-guessing attacks.
- **citext:** case-insensitive text, so `A@x.com` and `a@x.com` count as the same email.
- **Constraints (UNIQUE, CHECK, FK):** the DB itself refuses bad data, even if the app has a bug.
- **Money in paise (integer):** never use float for money (0.1 + 0.2 = 0.30000000000000004).
- **AppError:** errors we throw on purpose: `notFound()`, `forbidden()` and so on. Each has a status and a stable `code`.
- **Error handler:** the last middleware. Every error becomes one JSON shape: `{ error: { code, message, request_id } }`.
- **zod validation:** checks the request shape before your code runs. Bad input means 400 with a field list.
- **Request id:** one id per request, in the response header and every log line. A user's report then leads you straight to the logs.
- **Structured logs (pino):** JSON logs, which are easy to search. Secrets are redacted.

## Map: Postgres error to HTTP
| Postgres code | Meaning | We return |
|---|---|---|
| 23505 | duplicate (email taken) | 409 |
| 23503 | points to a missing row | 400 |
| 23514 | breaks a CHECK rule | 400 |

## Break it (5 min each)
1. Edit `001_init.sql` (add a comment), run `npm run migrate`, read the error. Undo.
2. Create `002_test.sql` with a typo in the SQL, run migrate, then check `\dt` in psql: nothing from it exists. Delete the file.
3. `curl -X POST localhost:4000/health -H 'content-type: application/json' -d '{bad'`. Find the same `request_id` in the log.
4. In psql, insert an event whose `ends_at` is before `starts_at`. Which rule stops it?

psql: `docker exec -it ticketrush-postgres psql -U ticketrush -d ticketrush`

## Interview questions
- Why never edit an old migration?
- Why are DDL transactions useful? Does MySQL have them?
- UUID vs auto-increment id: trade-offs? (UUID: unguessable, can be made anywhere. Auto-increment: smaller, faster index, ordered.)
- Why validate both in the app (zod) AND in the DB (constraints)?
- What is a request id / correlation id for?
- Why store money as integers?

# Session 4: events, ticket types, public pages, Redis cache

## Recall notes
- **IDOR (Insecure Direct Object Reference):** changing an id in the URL to reach someone else's data. Fix: every query also checks `org_id` (`WHERE id = $1 AND org_id = $2`), so another org's event id just looks "not found".
- **PATCH with an allowlist:** column names can't be `$1` placeholders, so they come only from our own list. Values still go in as `$n`. zod `.strict()` rejects unknown fields like `status`.
- **State machine:** draft → published or cancelled; published → cancelled; cancelled is final. Invalid moves get 409.
- **`UPDATE ... WHERE status = <old>`:** only changes it if nobody changed it meanwhile (two clicks can't both win). This is optimistic concurrency.
- **Cache-aside:** read Redis; on a miss, read Postgres, then save to Redis with a TTL.
- **TTL (60 s):** the safety net. Even if we forget to clear a key, stale data lives at most 60 s.
- **Invalidation:** on any edit, delete the keys. On a slug change, delete the OLD key too.
- **Don't cache per-request values:** `on_sale` depends on the current time, so it's computed after the cache.
- **Don't cache "not found":** a draft or wrong link returns 404 without filling Redis with junk.
- **Cache must never break reads:** if Redis is down or slow, read from Postgres. Bug found: the first request took 2.5 s when Redis died. Fix: `disableOfflineQueue` plus a 150 ms limit on cache reads. Now 24 ms.
- **X-Cache header (HIT/MISS):** shows you whether the response came from Redis.
- **Times with offsets:** send `2027-02-14T18:00:00+05:30`; Postgres stores the exact instant (shows it in UTC).

## API added
| Method | Path | Who |
|---|---|---|
| POST / GET | /orgs/:orgId/events | owner, staff / any member |
| GET / PATCH | /orgs/:orgId/events/:eventId | any member / owner, staff |
| POST | /orgs/:orgId/events/:eventId/status | owner, staff |
| POST | /orgs/:orgId/events/:eventId/ticket-types | owner, staff |
| PATCH / DELETE | …/ticket-types/:ticketTypeId | owner, staff (delete only in draft) |
| GET | /public/orgs/:orgSlug/events(/:eventSlug) | anyone, cached |

## Break it
1. Call a public event twice and watch `X-Cache` go MISS, then HIT. Edit the title, call again: MISS with the new title.
2. In `services/events.service.js`, remove the `clearCache(...)` line in `updateEvent`, edit, and read the public page: old data for up to 60 s. That is a stale-cache bug.
3. `docker stop ticketrush-redis`, call the public page (still works), then `docker start ticketrush-redis`.
4. Remove `AND org_id = $2` from `findEventOrFail` in `services/events.service.js`. Can a user from another org read your event now?

## Interview questions
- What is IDOR, and how do you prevent it?
- Cache-aside vs write-through? (Cache-aside fills on read. Write-through writes the cache on every write.)
- How do you invalidate a cache? What if invalidation fails? (TTL as a safety net.)
- What happens to your app if Redis goes down?
- What is a cache stampede? (A popular key expires and 1,000 requests all hit the DB together. Fixes: a lock/single-flight, early refresh, or random TTL.)
- Why can't column names be query placeholders?

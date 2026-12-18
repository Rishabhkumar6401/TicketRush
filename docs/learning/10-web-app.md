# Session 10: the web app (Next.js)

## How a click reaches the API
```
browser ──> web app (Next.js, :3100) ── rewrite /api/* and /auth/* ──> API (:4000)
```
The browser never calls the API directly. So the refresh cookie is "ours" (same site) and there is no CORS to configure.

## Recall notes
- **Access token in memory, refresh token in an httpOnly cookie.** A page reload loses the access token, so the app calls `/auth/refresh` on load (`lib/auth.js`). Scripts can't read either token from storage.
- **One refresh at a time** (`refreshSession` in `lib/api.js`). Refresh tokens work once; two parallel refreshes would make the second look like a stolen token.
- **Expired token, retry once:** a 401 `TOKEN_EXPIRED` triggers one refresh and one retry of the same request.
- **Idempotency key per booking attempt** (`EventPage.js`): a retry after a network error sends the same key, so the API answers with the first order instead of creating a second one. Changing ticket type or quantity starts a new attempt.
- **Live seats:** the event page re-reads the event every 5 s; the API answers seats left from a 2-second Redis cache.
- **Fake checkout only without keys:** with Razorpay keys the real checkout opens; without them a test sheet calls `/orders/:id/fake-payment`, which the API refuses when keys are set.
- **The UI hides what your role can't do** (`lib/useOrg.js`), but the API still checks every request. Hiding a button is not security.

## Break it
1. In `lib/api.js`, remove the shared `refreshInFlight` and open two tabs after the token expires. Watch one tab get logged out (REFRESH_RACE or reuse).
2. In `EventPage.js`, make every click generate a new Idempotency-Key, throttle the network in devtools and double-click "Hold my seats". Count the orders.
3. Log in as staff (`staff@example.com`) and try the Refund endpoint with curl. The API says 403 even if you bring back the button.

## Interview questions
- Why not store the JWT in localStorage?
- Why proxy API calls through the Next.js server instead of calling the API from the browser?
- How does the UI stop a double click from creating two orders? What if the user's network drops after the server saved the order?
- Where are permissions enforced, and why both in the UI and the API?

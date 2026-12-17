# Session 3: login, JWT, refresh tokens, organizations, roles

## Recall notes
- **Authentication:** "who are you?" Done by the `auth` middleware, which checks the JWT.
- **Authorization:** "what may you do here?" Done by `isOrgMember`, `canEditOrg` or `isOrgOwner` (in `middlewares/orgAccess.js`), which check your role in this org.
- **bcrypt:** a slow, salted password hash. Slow on purpose (~200 ms) so guessing millions of passwords is impractical.
- **bcrypt runs on libuv's thread pool:** the event loop stays free while hashing. (Pure-JS bcryptjs would block it.)
- **72-byte limit:** bcrypt ignores anything after 72 bytes, so we refuse longer passwords.
- **Same login error for wrong email and wrong password:** attackers can't find out which emails have accounts.
- **Dummy hash for unknown emails:** both cases take ~200 ms, so timing doesn't leak which emails exist either.
- **Access token (JWT, 15 min):** signed proof "I am user X", sent as `Authorization: Bearer …`. Short life means a stolen one expires fast.
- **JWT is signed, not encrypted:** anyone can read it; nobody can change it without the secret. Never put secrets inside.
- **Refresh token (random, 30 days):** only used to get a new access token. Lives in an **httpOnly cookie**, which page JavaScript can't read, so XSS can't steal it.
- **Only its hash is stored:** a leaked database can't be used to log in.
- **Rotation:** each refresh token works once and is swapped for a new one.
- **Reuse detection:** an already-rotated token coming back means someone copied it, so we kill that whole login (the "family").
- **Two-tab race (bug found in review, fixed):** two tabs refresh together with the same token; one wins, the other looked like a thief and logged the user out. Fix: a token rotated **less than 10 s ago** coming back = race, not theft. Return `REFRESH_RACE`, keep the login alive, and **don't clear the cookie** (tabs share cookies, so clearing would delete the winner's new one). The frontend just retries.
- **SameSite=Lax cookie:** not sent on cross-site POSTs, which blocks CSRF.
- **TOKEN_EXPIRED code:** tells the frontend "call /auth/refresh, then retry".
- **Outsider gets 404, not 403:** they can't even learn the org exists.
- **Transaction:** creating an org + its owner row happens together or not at all.
- **FOR UPDATE:** locks the owner rows, so two owners removing each other at the same time can't leave zero owners.
- **Never edit an applied migration:** we needed a new column, so we added `003` instead of changing `002`.

## API so far
| Method | Path | Who |
|---|---|---|
| POST | /auth/signup, /auth/login | anyone |
| POST | /auth/refresh, /auth/logout | cookie |
| GET | /me | logged in |
| POST / GET | /orgs | logged in |
| GET | /orgs/:orgId, /orgs/:orgId/members | any member |
| POST / DELETE | /orgs/:orgId/members(/:userId) | owner |

## Try it (2 terminals: `npm run dev` in one)
```bash
B=localhost:4000; J='content-type: application/json'
curl -s -c jar -H "$J" -d '{"email":"me@test.com","password":"password123","name":"Me"}' $B/auth/signup
TOKEN=$(curl -s -c jar -H "$J" -d '{"email":"me@test.com","password":"password123"}' $B/auth/login | node -pe 'JSON.parse(require("fs").readFileSync(0)).accessToken')
curl -s -H "authorization: Bearer $TOKEN" $B/me
curl -s -H "authorization: Bearer $TOKEN" -H "$J" -d '{"name":"My Fest","slug":"my-fest"}' $B/orgs
```

## Break it
1. Paste your access token into jwt.io. You can read it. Change one letter and call `/me`: 401.
2. Copy `jar` to `jar2`, refresh with `jar`, then refresh with `jar2`. The second one kills the whole login.
3. In `services/auth.service.js`, remove the dummy hash and time a login for an unknown email vs a known one (`time curl ...`). See the difference?
4. Change `BCRYPT_COST` to 4 and to 14. How long does signup take?

## Interview questions
- Authentication vs authorization? (Know this one cold.)
- Why bcrypt and not SHA-256 for passwords? (SHA is fast, so cracking is fast. bcrypt is slow and salted.)
- Access vs refresh token? Why two?
- Where do you store tokens in the browser? (Access in memory, refresh in an httpOnly cookie.)
- What is refresh token rotation and reuse detection? What goes wrong with 2 tabs, and how do you fix it? (Grace window + one refresh at a time in the frontend.)
- JWT: how is it verified? Can you log someone out of a JWT? (Not directly. Short expiry plus revoking the refresh token.)
- 401 vs 403 vs 404 for "not allowed"?

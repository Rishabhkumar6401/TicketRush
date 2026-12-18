# Deploy: free public demo

Everything runs on **one free server** with Docker Compose. Only Caddy faces the internet.

```
visitor ──HTTPS──> Caddy (80/443, free Let's Encrypt cert)
                     ├── /webhooks/*  ──> API (Node, 4000)
                     └── everything else ──> web (Next.js, 3100) ── /api/*, /auth/* ──> API
                                                     API ──> Postgres, Redis
                                     worker (emails, refunds) ──> Postgres, Redis, Mailpit/SMTP
```

Files: `api/Dockerfile`, `web/Dockerfile`, `deploy/docker-compose.yml`, `deploy/Caddyfile`, `deploy/.env.example`.

## Fastest: your laptop + a free pages.dev link
Used for the first live demo (no server, no domain). The link never changes; the app answers only while the laptop runs.
```
visitor ──> ticketrush.pages.dev (Cloudflare Pages Function, deploy/pages-proxy/)
              └──> Cloudflare quick tunnel (new random address on every start)
                     └──> this laptop: docker compose -p ticketrush-live (Caddy on :8095)
```
```bash
cd deploy
./go-live.sh            # start app + tunnel, point the proxy at it (run again after a reboot)
./go-live.sh --offline  # show the "demo is resting" page
docker compose -p ticketrush-live exec api node scripts/seed-demo.js   # first time only
```
Needs `deploy/.env` (SITE_ADDRESS=:80, HTTP_PORT=8095, PUBLIC_URL=https://ticketrush.pages.dev) and wrangler logged in to the Cloudflare account.
When the laptop is off, the proxy shows `pages-proxy/public/offline.html` with screenshots instead of an error.
Razorpay webhook URL for this setup: `https://ticketrush.pages.dev/webhooks/razorpay`.

## Always on: one server

## What you need (all free)
| Thing | Where | Note |
|---|---|---|
| Server | Oracle Cloud "Always Free" | Asks for a card to verify you; Always Free resources are not charged |
| Domain | duckdns.org | Free subdomain like `ticketrush.duckdns.org` |
| Payments | Razorpay **Test Mode** | Test keys work without KYC; visitors pay with test cards, no real money |
| Email (optional) | Brevo free plan (SMTP) | Without it, emails stay in the internal Mailpit; tickets still show in the app |

## 1. Create the server
1. Oracle Cloud → Compute → Instances → Create.
2. Image: **Ubuntu 24.04**. Shape: **VM.Standard.A1.Flex, 2 OCPU, 12 GB** (ARM).
   If it says "out of capacity", try another availability domain or later, or use `VM.Standard.E2.1.Micro` (1 GB RAM, add swap: see Troubleshooting).
3. Add your SSH public key, keep "Assign public IPv4". Create, and note the public IP.
4. Open ports 80 and 443, in **two** places (Oracle blocks them twice):
   - Networking → your VCN → Security List → Add Ingress Rules: source `0.0.0.0/0`, TCP, ports `80` and `443`.
   - On the server itself (Oracle's Ubuntu image has its own firewall rules):
     ```bash
     sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
     sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
     sudo netfilter-persistent save
     ```

## 2. Point the domain at it
duckdns.org → log in → add a subdomain → put the server's public IP → update.
Check from your laptop: `ping ticketrush.duckdns.org` shows that IP.

## 3. Install Docker and start everything
```bash
ssh ubuntu@<server-ip>
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER && exit      # log in again so the group applies

git clone https://github.com/Rishabhkumar6401/TicketRush.git
cd TicketRush/deploy
cp .env.example .env
nano .env        # fill every value; use `openssl rand -hex 32` for the secrets
docker compose up -d --build
docker compose logs -f api                  # wait for "listening on ..."
```
Open `https://<your-domain>` and `https://<your-domain>/api/health`. The first visit can take a few seconds while Caddy gets the certificate.
The first build takes a few minutes (it builds the API and the web app).

## 4. Demo data
```bash
docker compose exec api node scripts/seed-demo.js
```
Creates "Demo College Fest" (`/public/orgs/demo-fest/events`) with 3 events, and these logins (password `rush-demo-2027`):
organizer@example.com (owner), staff@example.com (staff), buyer@example.com (buyer).

Visitors will change and break things, so reset the demo every night at 3:00 IST (the server clock is UTC):
```bash
crontab -e
# add this line:
30 21 * * * cd ~/TicketRush/deploy && docker compose exec -T api node scripts/seed-demo.js --reset >> ~/demo-reset.log 2>&1
```
`--reset` deletes **all** data, so it refuses to run unless `DEMO_MODE=true`.

## 5. Razorpay webhook
Razorpay Dashboard (Test Mode) → Webhooks → Add:
- URL: `https://<your-domain>/webhooks/razorpay`
- Secret: the same value as `RAZORPAY_WEBHOOK_SECRET`
- Events: `payment.captured`, `order.paid`, `refund.processed`, `refund.failed`

## Update after you push new code
```bash
cd ~/TicketRush && git pull && cd deploy && docker compose up -d --build
```
New migrations run by themselves when the API starts.

## Useful commands
```bash
docker compose ps                         # what's running, healthy or not
docker compose logs -f api                # API logs
docker compose exec postgres psql -U ticketrush   # SQL shell
docker compose restart api
```

## Troubleshooting
- **Browser can't connect:** port 80/443 not open in one of the two places in step 1.4.
- **Caddy certificate error in the logs:** the domain doesn't point at this server yet, or port 80 is closed (Let's Encrypt checks over port 80).
- **API keeps restarting:** `docker compose logs api`. Usually a missing value in `.env` (all of POSTGRES_PASSWORD, JWT_SECRET, TICKET_SIGNING_KEY and the Razorpay keys are required).
- **Emails don't arrive:** without `SMTP_URL` they stay in the internal Mailpit on purpose. Set a real SMTP server in `.env`.
- **1 GB server runs out of memory:** add 2 GB swap:
  `sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile && echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab`

## If Oracle doesn't work out
The same Docker image runs on other hosts. Example: API on Render (Docker), Postgres on Neon, Redis on Upstash. Set the same env vars as `deploy/docker-compose.yml`, with Neon's `DATABASE_URL` (keep `?sslmode=require`) and Upstash's `rediss://` URL. Downsides: Render's free API sleeps after 15 min idle (about 1 min to wake), and Upstash's free plan counts every Redis command (the BullMQ worker from Session 7 uses many).

## Recall notes
- **Reverse proxy:** Caddy takes HTTPS from the internet and passes plain HTTP inside Docker's network. The API never handles certificates.
- **Two hops:** browser calls go Caddy, then the web app (Next.js rewrites), then the API, so the login cookie is same-site and no CORS is needed. Webhooks skip the web app.
- **Only 80/443 are open.** Postgres and Redis have no `ports:` in the production compose, so the internet can't reach them at all.
- **`trust proxy`:** behind proxies, every request comes from the last proxy's IP. `TRUST_PROXY=2` tells Express to read the real visitor IP from `X-Forwarded-For`, trusting exactly two hops (Caddy and the web app). Caddy replaces any `X-Forwarded-For` a visitor sends, so it can't be faked.
- **`exec node` in the Dockerfile:** makes node the main process, so `docker compose stop` sends SIGTERM to node and our graceful shutdown runs.
- **Healthcheck + `depends_on: service_healthy`:** the API starts only after Postgres and Redis answer, and Docker shows if the API stops answering `/health`.
- **Log limits:** without `max-size`, Docker logs grow until the disk is full.
- **Redis `noeviction`:** when memory is full, Redis refuses writes instead of quietly deleting keys. Queue jobs must never vanish.

## Interview questions
- Why put a reverse proxy in front of Node instead of exposing Node directly?
- Your API logs show every request from the same IP. Why, and how do you fix it safely?
- How do migrations run on deploy? What if two servers start at once? (Advisory lock in `migrate.js`.)
- Why build the image on the server, not on your laptop? (ARM server vs x86 laptop.)
- What happens to in-flight requests when you deploy a new version?

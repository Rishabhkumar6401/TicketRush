#!/usr/bin/env bash
# Puts the TicketRush server on this machine online at https://<project>.pages.dev:
#   1. starts the app (docker compose, Caddy on port 8095)
#   2. opens a free Cloudflare quick tunnel to it (a new random address every time)
#   3. points the Pages proxy at that address, so the pages.dev link never changes
# Run it again after a reboot or after stopping Docker.
#   ./go-live.sh            (from the deploy/ folder)
#   ./go-live.sh --offline  (shows the "demo is offline" page)
set -euo pipefail
cd "$(dirname "$0")"

PROJECT="${PAGES_PROJECT:-ticketrush}"
STACK="ticketrush-live"
TUNNEL="ticketrush-tunnel"
WRANGLER="npx -y wrangler@4.176.0"

point_proxy_at() {
  printf '// Written by deploy/go-live.sh: the current address of the Cloudflare quick tunnel.\n// Empty means the demo server is offline.\nexport const ORIGIN = "%s";\n' "$1" > pages-proxy/origin.js
  (cd pages-proxy && $WRANGLER pages deploy public --project-name "$PROJECT" --branch main --commit-dirty=true)
}

if [ "${1:-}" = "--offline" ]; then
  docker rm -f "$TUNNEL" >/dev/null 2>&1 || true
  point_proxy_at ""
  echo "Offline page is live."
  exit 0
fi

echo "1/3 Starting the app..."
docker compose -p "$STACK" up -d --build
until docker compose -p "$STACK" ps api --format '{{.Status}}' | grep -q healthy; do sleep 2; done

echo "2/3 Opening the tunnel..."
docker rm -f "$TUNNEL" >/dev/null 2>&1 || true
docker run -d --name "$TUNNEL" --restart unless-stopped --network host \
  cloudflare/cloudflared:2025.11.1 tunnel --no-autoupdate --url http://localhost:8095 >/dev/null
TUNNEL_URL=""
for _ in $(seq 1 30); do
  TUNNEL_URL=$(docker logs "$TUNNEL" 2>&1 | grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' | head -1 || true)
  [ -n "$TUNNEL_URL" ] && break
  sleep 2
done
[ -n "$TUNNEL_URL" ] || { echo "The tunnel did not start. See: docker logs $TUNNEL"; exit 1; }
echo "   tunnel: $TUNNEL_URL"

echo "3/3 Pointing https://$PROJECT.pages.dev at it..."
point_proxy_at "$TUNNEL_URL"
echo "Live. Open your pages.dev link (it can take up to a minute the first time)."

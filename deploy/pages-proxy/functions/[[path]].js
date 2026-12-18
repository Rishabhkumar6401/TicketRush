// Cloudflare Pages Function: forwards every request on <project>.pages.dev to the
// TicketRush server, which runs on a laptop behind a Cloudflare quick tunnel.
// The tunnel address changes on every restart; this link never does.
// If the server is off, visitors get offline.html instead of an error.
import { ORIGIN } from "../origin.js";

const OFFLINE_STATUSES = [502, 503, 504, 520, 521, 522, 523, 524, 530];

export async function onRequest({ request, env }) {
  const url = new URL(request.url);

  // Files of the offline page itself are served from this project.
  if (url.pathname === "/offline.html" || url.pathname.startsWith("/shots/")) {
    return env.ASSETS.fetch(request);
  }
  if (!ORIGIN) {
    return offline(request, env);
  }

  const target = new URL(url.pathname + url.search, ORIGIN);
  try {
    const response = await fetch(new Request(target, request), { redirect: "manual" });
    if (OFFLINE_STATUSES.includes(response.status)) {
      return offline(request, env);
    }
    return keepUsersOnThisSite(response, url.origin);
  } catch {
    return offline(request, env);
  }
}

// A redirect to the tunnel's own address would send the visitor off this link.
function keepUsersOnThisSite(response, siteOrigin) {
  const location = response.headers.get("location");
  if (!location || !location.startsWith(ORIGIN)) return response;

  const headers = new Headers(response.headers);
  headers.set("location", siteOrigin + location.slice(ORIGIN.length));
  return new Response(response.body, { status: response.status, headers });
}

async function offline(request, env) {
  const page = await env.ASSETS.fetch(new URL("/offline.html", request.url));
  return new Response(page.body, {
    status: 503,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}

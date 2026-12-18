// Talks to the TicketRush API. Requests go to this app's own /api and /auth paths,
// which next.config.mjs passes on to the API server.
//
// The access token lives only in memory (not localStorage, where any script could read it).
// The refresh token is an httpOnly cookie the browser sends to /auth by itself.

let accessToken = null;
let refreshInFlight = null;

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function setAccessToken(token) {
  accessToken = token;
}

// Calls an API endpoint, for example api("/orders", { method: "POST", body: {...} }).
export function api(path, options) {
  return request(`/api${path}`, options);
}

// Login, signup, logout: these go to /auth so the cookie (path=/auth) is set and sent.
export function authApi(path, options) {
  return request(`/auth${path}`, { ...options, retry: false });
}

// Gets a new access token with the refresh cookie.
// Many requests can notice an expired token at the same moment; they all share ONE refresh,
// because each refresh token works only once.
export function refreshSession() {
  if (!refreshInFlight) {
    refreshInFlight = authApi("/refresh", { method: "POST" })
      .then((data) => {
        accessToken = data.accessToken;
        return data;
      })
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

async function request(url, { method = "GET", body, headers = {}, retry = true } = {}) {
  const response = await fetch(url, {
    method,
    headers: {
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
      ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (response.ok) return data;

  const error = data?.error || {};
  // The access token lasts 15 minutes. Refresh once and try again.
  if (response.status === 401 && error.code === "TOKEN_EXPIRED" && retry) {
    await refreshSession();
    return request(url, { method, body, headers, retry: false });
  }
  throw new ApiError(response.status, error.code || "UNKNOWN", error.message || "Something went wrong");
}

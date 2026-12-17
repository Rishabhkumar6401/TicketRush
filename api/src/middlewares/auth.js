// Checks the "Authorization: Bearer <token>" header and sets req.user.
const { verifyAccessToken } = require("../helpers/tokens");
const { unauthorized } = require("../helpers/errors");

function auth(req, res, next) {
  const [scheme, token] = (req.get("authorization") || "").split(" ");
  if (scheme !== "Bearer" || !token) {
    throw unauthorized();
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub };
  } catch (err) {
    // The frontend sees TOKEN_EXPIRED, calls /auth/refresh, then retries.
    if (err.name === "TokenExpiredError") {
      throw unauthorized("Session expired", "TOKEN_EXPIRED");
    }
    throw unauthorized();
  }

  next();
}

module.exports = { auth };

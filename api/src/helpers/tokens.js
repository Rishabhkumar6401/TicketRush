// Access token: a short-lived JWT sent on every request.
// Refresh token: a long random string, only used to get a new access token.
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const config = require("../config");

const ACCESS_TOKEN_TTL = "15m";
const REFRESH_DAYS = 30;
const ISSUER = "ticketrush";

function signAccessToken(userId) {
  return jwt.sign({ sub: userId }, config.jwtSecret, {
    algorithm: "HS256",
    expiresIn: ACCESS_TOKEN_TTL,
    issuer: ISSUER,
  });
}

// Throws if the token is expired, tampered with, or not ours.
function verifyAccessToken(token) {
  return jwt.verify(token, config.jwtSecret, { algorithms: ["HS256"], issuer: ISSUER });
}

function newRefreshToken() {
  return crypto.randomBytes(32).toString("base64url");
}

// We only store the hash, so a leaked database doesn't leak working tokens.
function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function refreshTokenExpiry() {
  return new Date(Date.now() + REFRESH_DAYS * 24 * 60 * 60 * 1000);
}

module.exports = {
  REFRESH_DAYS,
  signAccessToken,
  verifyAccessToken,
  newRefreshToken,
  hashToken,
  refreshTokenExpiry,
};

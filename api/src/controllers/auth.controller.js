const config = require("../config");
const authService = require("../services/auth.service");
const { validateInput } = require("../helpers/validateInput");
const { REFRESH_DAYS } = require("../helpers/tokens");
const { signupSchema, loginSchema } = require("../validators/auth.validator");

// The refresh token lives in an httpOnly cookie, so page JavaScript (and XSS) can't read it.
const COOKIE_NAME = "rt";
const cookieOptions = {
  httpOnly: true,
  secure: config.isProd,  // HTTPS only in production
  sameSite: "lax",        // not sent on cross-site POSTs
  path: "/auth",          // only sent to /auth routes
  maxAge: REFRESH_DAYS * 24 * 60 * 60 * 1000,
};

async function signup(req, res) {
  const data = validateInput(signupSchema, req.body);
  const session = await authService.signup(data, getClientInfo(req));
  sendSession(res, 201, session);
}

async function login(req, res) {
  const data = validateInput(loginSchema, req.body);
  const session = await authService.login(data, getClientInfo(req));
  sendSession(res, 200, session);
}

async function refresh(req, res) {
  try {
    const session = await authService.refresh(req.cookies[COOKIE_NAME], getClientInfo(req));
    sendSession(res, 200, session);
  } catch (err) {
    // On REFRESH_RACE the other tab just set a new cookie. Clearing it would log the user out.
    if (err.code !== "REFRESH_RACE") {
      res.clearCookie(COOKIE_NAME, { path: "/auth" });
    }
    throw err;
  }
}

async function logout(req, res) {
  await authService.logout(req.cookies[COOKIE_NAME]);
  res.clearCookie(COOKIE_NAME, { path: "/auth" });
  res.status(204).end();
}

async function me(req, res) {
  const result = await authService.getMe(req.user.id);
  res.json(result);
}

// ---- helpers ----

function getClientInfo(req) {
  const userAgent = req.get("user-agent");
  return { userAgent: userAgent ? userAgent.slice(0, 300) : null, ip: req.ip };
}

// The refresh token goes in the cookie, everything else in the JSON body.
function sendSession(res, status, session) {
  const { refreshToken, ...body } = session;
  res.cookie(COOKIE_NAME, refreshToken, cookieOptions);
  res.status(status).json(body);
}

module.exports = { signup, login, refresh, logout, me };

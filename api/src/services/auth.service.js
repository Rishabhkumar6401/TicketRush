const bcrypt = require("bcrypt");
const crypto = require("crypto");
const { pool, withTransaction } = require("../db");
const tokens = require("../helpers/tokens");
const { unauthorized, conflict } = require("../helpers/errors");
const { listMyOrgs } = require("./orgs.service");

const BCRYPT_COST = 12; // about 200 ms per hash: slow for attackers, fine for users

// Two tabs refreshing at the same moment send the same token. Inside this window
// we treat it as a race, not as a stolen token.
const RACE_GRACE_SECONDS = 10;

// Used when the email doesn't exist, so a wrong email takes as long as a wrong password.
// Otherwise attackers could time the response to find out which emails have accounts.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", BCRYPT_COST);

async function signup({ email, password, name }, clientInfo) {
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);

  let user;
  try {
    const { rows } = await pool.query(
      `
      INSERT INTO users (email, password_hash, name)
      VALUES ($1, $2, $3)
      RETURNING id, email, name, created_at
      `,
      [email, passwordHash, name],
    );
    user = rows[0];
  } catch (err) {
    if (err.code === "23505") throw conflict("An account with this email already exists", "EMAIL_TAKEN");
    throw err;
  }

  const session = await startSession(user.id, clientInfo);
  return { user, ...session };
}

async function login({ email, password }, clientInfo) {
  const { rows } = await pool.query(
    `SELECT id, email, name, created_at, password_hash FROM users WHERE email = $1`,
    [email],
  );
  const user = rows[0];
  const passwordOk = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);

  // Same message for both cases, so we never reveal which emails exist.
  if (!user || !passwordOk) {
    throw unauthorized("Email or password is wrong");
  }

  const session = await startSession(user.id, clientInfo);
  const { password_hash, ...safeUser } = user; // never send the hash back
  return { user: safeUser, ...session };
}

// Each refresh token works once: using it returns a new one and retires the old one.
// If a retired token shows up again, someone has a copy, so we end that whole login.
async function refresh(refreshToken, clientInfo) {
  if (!refreshToken) throw unauthorized("Please log in again");
  const tokenHash = tokens.hashToken(refreshToken);

  const result = await withTransaction(async (db) => {
    // One UPDATE marks the token as used. If two requests race, only one gets a row back.
    const { rows } = await db.query(
      `
      UPDATE refresh_tokens
      SET revoked_at = now(), revoked_reason = 'rotated'
      WHERE token_hash = $1
        AND revoked_at IS NULL
        AND expires_at > now()
      RETURNING user_id, family_id
      `,
      [tokenHash],
    );
    const current = rows[0];

    if (current) {
      const newToken = await issueRefreshToken(current.user_id, current.family_id, clientInfo, db);
      return { accessToken: tokens.signAccessToken(current.user_id), refreshToken: newToken };
    }

    // Not usable. Was it already swapped for a new one?
    const { rows: rotated } = await db.query(
      `
      SELECT family_id,
             revoked_at > now() - make_interval(secs => $2) AS just_rotated
      FROM refresh_tokens
      WHERE token_hash = $1
        AND revoked_reason = 'rotated'
      `,
      [tokenHash, RACE_GRACE_SECONDS],
    );

    if (rotated.length === 0) return { error: "invalid" }; // expired, logged out, or never existed
    if (rotated[0].just_rotated) return { error: "race" };

    // An old token came back: log out every device from that login.
    await db.query(
      `
      UPDATE refresh_tokens
      SET revoked_at = now(), revoked_reason = 'reuse'
      WHERE family_id = $1
        AND revoked_at IS NULL
      `,
      [rotated[0].family_id],
    );
    return { error: "reused" };
  });

  // We throw after the transaction, because throwing inside it would undo the logout above.
  if (result.error === "race") {
    throw unauthorized("Another tab already refreshed. Retry with the new cookie", "REFRESH_RACE");
  }
  if (result.error === "reused") {
    throw unauthorized("Session ended for security. Please log in again");
  }
  if (result.error) {
    throw unauthorized("Please log in again");
  }
  return result;
}

async function logout(refreshToken) {
  if (!refreshToken) return;

  await pool.query(
    `
    UPDATE refresh_tokens
    SET revoked_at = now(), revoked_reason = 'logout'
    WHERE token_hash = $1
      AND revoked_at IS NULL
    `,
    [tokens.hashToken(refreshToken)],
  );
}

async function getMe(userId) {
  const { rows } = await pool.query(
    `SELECT id, email, name, created_at FROM users WHERE id = $1`,
    [userId],
  );
  if (!rows[0]) throw unauthorized("Please log in again");

  const organizations = await listMyOrgs(userId);
  return { user: rows[0], organizations };
}

// ---- helpers ----

// A new login starts a new token "family". Every refresh after it stays in the same family.
async function startSession(userId, clientInfo) {
  const familyId = crypto.randomUUID();
  const refreshToken = await issueRefreshToken(userId, familyId, clientInfo);
  return { accessToken: tokens.signAccessToken(userId), refreshToken };
}

// Saves only the hash of the token, so a leaked database doesn't leak working tokens.
async function issueRefreshToken(userId, familyId, clientInfo, db = pool) {
  const token = tokens.newRefreshToken();

  await db.query(
    `
    INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at, user_agent, ip)
    VALUES ($1, $2, $3, $4, $5, $6)
    `,
    [
      userId,
      tokens.hashToken(token),
      familyId,
      tokens.refreshTokenExpiry(),
      clientInfo.userAgent,
      clientInfo.ip,
    ],
  );

  return token;
}

module.exports = { signup, login, refresh, logout, getMe };

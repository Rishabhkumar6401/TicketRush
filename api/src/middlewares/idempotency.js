// Idempotency-Key header: if the app sends the same request twice (network retry,
// double click), the second one gets the first answer back instead of booking again.
// Use after `auth`. Requests without the header work as normal.
const crypto = require("crypto");
const { pool } = require("../db");
const { logger } = require("../logger");
const { AppError, badRequest, conflict } = require("../helpers/errors");

async function idempotency(req, res, next) {
  const key = req.get("idempotency-key");
  if (!key) return next();
  if (key.length > 100) throw badRequest("Idempotency-Key is too long");

  const userId = req.user.id;
  const requestHash = crypto.createHash("sha256")
    .update(`${req.method} ${req.originalUrl} ${JSON.stringify(req.body)}`)
    .digest("hex");

  // Claim the key. Only one request can insert it (it's the primary key).
  const { rowCount } = await pool.query(
    `
    INSERT INTO idempotency_keys (user_id, key, request_hash)
    VALUES ($1, $2, $3)
    ON CONFLICT (user_id, key) DO NOTHING
    `,
    [userId, key, requestHash],
  );

  if (rowCount === 0) {
    return sendSavedResponse(req, res, { userId, key, requestHash });
  }

  // First time: let the request run, and save whatever we send back.
  const sendJson = res.json.bind(res);
  res.json = (body) => {
    saveResponse({ userId, key, statusCode: res.statusCode, body })
      .catch((err) => logger.error({ err: err.message }, "could not save idempotent response"))
      .finally(() => sendJson(body));
    return res;
  };
  next();
}

async function sendSavedResponse(req, res, { userId, key, requestHash }) {
  const { rows } = await pool.query(
    `SELECT request_hash, status_code, response FROM idempotency_keys WHERE user_id = $1 AND key = $2`,
    [userId, key],
  );
  const saved = rows[0];

  if (saved.request_hash !== requestHash) {
    throw new AppError(422, "IDEMPOTENCY_KEY_REUSED", "This Idempotency-Key was used for a different request");
  }
  if (saved.status_code === null) {
    throw conflict("The first request with this key is still running", "REQUEST_IN_PROGRESS");
  }

  res.set("Idempotent-Replayed", "true");
  res.status(saved.status_code).json(saved.response);
}

async function saveResponse({ userId, key, statusCode, body }) {
  // A server error might succeed on retry, so forget the key instead of saving the error.
  if (statusCode >= 500) {
    await pool.query(`DELETE FROM idempotency_keys WHERE user_id = $1 AND key = $2`, [userId, key]);
    return;
  }
  await pool.query(
    `UPDATE idempotency_keys SET status_code = $3, response = $4 WHERE user_id = $1 AND key = $2`,
    [userId, key, statusCode, body],
  );
}

module.exports = { idempotency };

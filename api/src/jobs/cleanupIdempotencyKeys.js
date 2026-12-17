// Idempotency keys only matter for a short time (retries happen within minutes).
// Once an hour, delete the ones older than a day.
const { pool } = require("../db");
const { logger } = require("../logger");

const EVERY_MS = 60 * 60 * 1000;

function startIdempotencyCleanupJob() {
  const timer = setInterval(async () => {
    try {
      await pool.query(`DELETE FROM idempotency_keys WHERE created_at < now() - interval '24 hours'`);
    } catch (err) {
      logger.error({ err: err.message }, "idempotency cleanup failed");
    }
  }, EVERY_MS);

  return () => clearInterval(timer);
}

module.exports = { startIdempotencyCleanupJob };

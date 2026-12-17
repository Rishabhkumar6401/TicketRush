// Every few seconds: find held orders whose time is up, mark them expired,
// and give their seats back.
const config = require("../config");
const { pool } = require("../db");
const { logger } = require("../logger");

const BATCH_SIZE = 500;

// One statement does it all, so it's safe even if two servers run this job at once:
// SKIP LOCKED makes each server take different rows instead of waiting on each other.
async function releaseExpiredHolds() {
  const { rows } = await pool.query(
    `
    WITH expired AS (
      UPDATE orders
      SET status = 'expired'
      WHERE id IN (
        SELECT id
        FROM orders
        WHERE status = 'held' AND hold_expires_at <= now()
        ORDER BY hold_expires_at
        LIMIT $1
        FOR UPDATE SKIP LOCKED
      )
      RETURNING ticket_type_id, quantity
    ),
    seats_back AS (
      SELECT ticket_type_id, sum(quantity)::int AS seats
      FROM expired
      GROUP BY ticket_type_id
    )
    UPDATE ticket_types t
    SET reserved = t.reserved - seats_back.seats
    FROM seats_back
    WHERE t.id = seats_back.ticket_type_id
    RETURNING seats_back.seats
    `,
    [BATCH_SIZE],
  );

  return rows.reduce((total, row) => total + row.seats, 0);
}

// Starts the job. Returns a function that stops it (used on shutdown).
function startHoldExpiryJob() {
  let running = false;

  const timer = setInterval(async () => {
    if (running) return; // the last run is still going, skip this tick
    running = true;
    try {
      const seats = await releaseExpiredHolds();
      if (seats > 0) logger.info({ seats }, "released seats from expired holds");
    } catch (err) {
      logger.error({ err: err.message }, "hold expiry job failed");
    } finally {
      running = false;
    }
  }, config.holdSweepSeconds * 1000);

  return () => clearInterval(timer);
}

module.exports = { startHoldExpiryJob, releaseExpiredHolds };

// Safety net, every 5 minutes: finds work that should have a job but may not have one
// (Redis was down when the API tried to add it, or the worker was stopped).
// Adding again is safe: the jobId skips jobs that already exist, and the workers check the status first.
const { pool } = require("../db");
const { logger } = require("../logger");
const { queueRefund, queueTicketEmail } = require("../queues");

const EVERY_MS = 5 * 60 * 1000;

async function requeueStuckWork() {
  const { rows: refunds } = await pool.query(
    `SELECT id FROM orders WHERE status = 'refund_pending' ORDER BY created_at LIMIT 500`,
  );
  // Paid a few minutes ago (or more) and still no ticket email. Older than 2 days: too late to matter.
  const { rows: emails } = await pool.query(
    `
    SELECT id
    FROM orders
    WHERE status = 'paid'
      AND tickets_emailed_at IS NULL
      AND paid_at < now() - interval '3 minutes'
      AND paid_at > now() - interval '2 days'
    LIMIT 500
    `,
  );

  for (const row of refunds) await queueRefund(row.id);
  for (const row of emails) await queueTicketEmail(row.id);
  return { refunds: refunds.length, emails: emails.length };
}

function startRequeueJob() {
  let running = false;

  const run = async () => {
    if (running) return;
    running = true;
    try {
      const found = await requeueStuckWork();
      if (found.refunds || found.emails) logger.info(found, "requeued stuck work");
    } catch (err) {
      logger.error({ err: err.message }, "requeue job failed");
    } finally {
      running = false;
    }
  };

  run(); // once at start, then every 5 minutes
  const timer = setInterval(run, EVERY_MS);
  return () => clearInterval(timer);
}

module.exports = { startRequeueJob, requeueStuckWork };

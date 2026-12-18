// Starts the HTTP server and shuts it down cleanly.
const config = require("./config");
const { createApp } = require("./app");
const { pool } = require("./db");
const { redis } = require("./redis");
const { logger } = require("./logger");
const { startHoldExpiryJob } = require("./jobs/expireHolds");
const { startIdempotencyCleanupJob } = require("./jobs/cleanupIdempotencyKeys");
const { closeQueues } = require("./queues");

async function start() {
  await redis.connect();
  const app = createApp();

  const server = app.listen(config.port, () => {
    logger.info(`listening on http://localhost:${config.port} (booking: ${config.bookingStrategy})`);
  });
  const stopHoldExpiryJob = startHoldExpiryJob();
  const stopIdempotencyCleanupJob = startIdempotencyCleanupJob();
  if (config.razorpay.fake) logger.warn("payments in FAKE mode (no Razorpay keys in .env)");

  // Graceful shutdown: when Docker/PM2/Ctrl+C asks us to stop (SIGTERM / SIGINT),
  // stop accepting new requests, let in-flight requests finish, then close DB and Redis.
  let shuttingDown = false;
  async function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info(`${signal} received, shutting down...`);

    // If something hangs, force exit after 10 s.
    setTimeout(() => {
      logger.error("forced exit after 10 s");
      process.exit(1);
    }, 10_000).unref();

    stopHoldExpiryJob();
    stopIdempotencyCleanupJob();
    server.close(async () => {
      await closeQueues();
      await pool.end();
      await redis.quit();
      logger.info("closed cleanly");
      process.exit(0);
    });
  }

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

start().catch((err) => {
  logger.error({ err }, "failed to start");
  process.exit(1);
});

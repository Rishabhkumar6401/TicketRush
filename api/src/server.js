// Starts the HTTP server and shuts it down cleanly.
const config = require("./config");
const { createApp } = require("./app");
const { pool } = require("./db");
const { redis } = require("./redis");

async function start() {
  await redis.connect();
  const app = createApp();

  const server = app.listen(config.port, () => {
    console.log(`[api] listening on http://localhost:${config.port}`);
  });

  // Graceful shutdown: when Docker/PM2/Ctrl+C asks us to stop (SIGTERM / SIGINT),
  // stop accepting new requests, let in-flight requests finish, then close DB and Redis.
  let shuttingDown = false;
  async function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`[api] ${signal} received, shutting down...`);

    // If something hangs, force exit after 10 s (Claude's pick).
    setTimeout(() => {
      console.error("[api] forced exit after 10 s");
      process.exit(1);
    }, 10_000).unref();

    server.close(async () => {
      await pool.end();
      await redis.quit();
      console.log("[api] closed cleanly");
      process.exit(0);
    });
  }

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

start().catch((err) => {
  console.error("[api] failed to start:", err.message);
  process.exit(1);
});

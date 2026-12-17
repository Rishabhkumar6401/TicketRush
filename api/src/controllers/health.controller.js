const { pool } = require("../db");
const { redis } = require("../redis");

// Is the API alive, and can it reach Postgres and Redis?
async function health(req, res) {
  // Both checks run at the same time.
  const [postgres, redisStatus] = await Promise.all([
    check(() => pool.query("SELECT 1")),
    check(() => redis.ping()),
  ]);

  const healthy = postgres.ok && redisStatus.ok;
  res.status(healthy ? 200 : 503).json({
    status: healthy ? "ok" : "degraded",
    uptime_s: Math.round(process.uptime()),
    postgres,
    redis: redisStatus,
  });
}

// Runs one check, but never waits longer than 2 s.
async function check(fn, ms = 2000) {
  const started = Date.now();
  const timeout = new Promise((resolve, reject) => {
    setTimeout(() => reject(new Error("timeout")), ms);
  });

  try {
    await Promise.race([fn(), timeout]);
    return { ok: true, ms: Date.now() - started };
  } catch (err) {
    return { ok: false, ms: Date.now() - started, error: err.message };
  }
}

module.exports = { health };

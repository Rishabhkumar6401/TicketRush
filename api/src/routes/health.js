// GET /health -> is the API alive, and can it reach Postgres and Redis?
const express = require("express");
const { pool } = require("../db");
const { redis } = require("../redis");

const router = express.Router();

// Run a check, but never wait longer than `ms`.
async function check(fn, ms = 2000) {
  const started = Date.now();
  try {
    await Promise.race([
      fn(),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms)),
    ]);
    return { ok: true, ms: Date.now() - started };
  } catch (err) {
    return { ok: false, ms: Date.now() - started, error: err.message };
  }
}

router.get("/health", async (req, res) => {
  // Both checks run at the same time (Promise.all), not one after another.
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
});

module.exports = router;

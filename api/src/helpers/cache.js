// Redis cache helpers. The cache can make reads faster but must never make them fail:
// if Redis is down or slow, we read from Postgres.
const { redis } = require("../redis");
const { logger } = require("../logger");

const READ_TIMEOUT_MS = 150;

function withTimeout(promise, ms) {
  const timeout = new Promise((resolve, reject) => {
    setTimeout(() => reject(new Error(`cache timeout after ${ms} ms`)), ms);
  });
  return Promise.race([promise, timeout]);
}

// Returns { value, hit }. On a miss it runs load() and saves the result for ttlSeconds.
async function cached(key, ttlSeconds, load) {
  try {
    const saved = await withTimeout(redis.get(key), READ_TIMEOUT_MS);
    if (saved !== null) {
      return { value: JSON.parse(saved), hit: true };
    }
  } catch (err) {
    logger.warn({ err: err.message, key }, "cache read failed, using database");
  }

  const value = await load();

  // Don't cache "not found", or Redis fills up with junk keys.
  if (value !== null && value !== undefined) {
    redis.set(key, JSON.stringify(value), { EX: ttlSeconds })
      .catch((err) => logger.warn({ err: err.message, key }, "cache write failed"));
  }

  return { value, hit: false };
}

// Delete keys after a change. If this fails, the old value lives until its TTL ends.
async function clearCache(keys) {
  if (keys.length === 0) return;

  try {
    await redis.del(keys);
  } catch (err) {
    logger.warn({ err: err.message, keys }, "cache clear failed");
  }
}

module.exports = { cached, clearCache };

// A simple Redis lock: only one request at a time may hold a given key.
const crypto = require("crypto");
const { redis } = require("../redis");
const { AppError } = require("./errors");

// Delete the key only if it's still OUR lock. If our lock already expired and
// someone else took it, a plain DEL would delete their lock.
const RELEASE_SCRIPT = `
if redis.call("get", KEYS[1]) == ARGV[1] then
  return redis.call("del", KEYS[1])
end
return 0
`;

// Tries to get the lock until waitMs runs out. The lock frees itself after ttlMs
// even if this process crashes, so a dead server can't block everyone forever.
async function acquireLock(key, { ttlMs = 5000, waitMs = 3000 } = {}) {
  const token = crypto.randomUUID();
  const giveUpAt = Date.now() + waitMs;

  while (Date.now() < giveUpAt) {
    const ok = await redis.set(key, token, { NX: true, PX: ttlMs });
    if (ok) return { key, token };

    // Wait a little (with some randomness, so everyone doesn't retry at the same moment).
    await sleep(10 + Math.random() * 20);
  }

  throw new AppError(503, "BUSY", "Too many people are booking right now. Please try again");
}

async function releaseLock(lock) {
  await redis.eval(RELEASE_SCRIPT, { keys: [lock.key], arguments: [lock.token] });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

module.exports = { acquireLock, releaseLock };

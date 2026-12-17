// One shared Redis client for the whole app.
const { createClient } = require("redis");
const config = require("./config");
const { logger } = require("./logger");

// disableOfflineQueue: if Redis is down, commands fail at once instead of waiting
// in a queue (which made requests hang ~2.5 s when Redis died).
const redis = createClient({ url: config.redisUrl, disableOfflineQueue: true });

redis.on("error", (err) => {
  logger.error({ err: err.message }, "redis error");
});

module.exports = { redis };

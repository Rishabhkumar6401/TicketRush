// One shared Redis client for the whole app.
const { createClient } = require("redis");
const config = require("./config");

const redis = createClient({ url: config.redisUrl });

redis.on("error", (err) => {
  console.error("[redis] error:", err.message);
});

module.exports = { redis };

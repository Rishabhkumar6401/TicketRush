// One place to read environment variables. Fail fast if something required is missing.
function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable ${name}. Copy .env.example to .env`);
  }
  return value;
}

const jwtSecret = required("JWT_SECRET");
if (jwtSecret.length < 32) {
  throw new Error("JWT_SECRET must be at least 32 characters. Generate one: openssl rand -hex 32");
}

// How seats are reserved. "naive" oversells on purpose (Session 5 demo).
const BOOKING_STRATEGIES = ["naive", "row_lock", "atomic", "redis_lock"];
const bookingStrategy = process.env.BOOKING_STRATEGY || "atomic";
if (!BOOKING_STRATEGIES.includes(bookingStrategy)) {
  throw new Error(`BOOKING_STRATEGY must be one of: ${BOOKING_STRATEGIES.join(", ")}`);
}

// Razorpay. Without keys (in development) payments run in "fake" mode:
// no calls to Razorpay, and signatures use the local test secrets below.
const isProd = process.env.NODE_ENV === "production";
const razorpayKeyId = process.env.RAZORPAY_KEY_ID || "";
if (isProd && !razorpayKeyId) {
  throw new Error("RAZORPAY_KEY_ID is required in production");
}
const razorpay = {
  fake: !razorpayKeyId,
  keyId: razorpayKeyId || "rzp_fake_key",
  keySecret: razorpayKeyId ? required("RAZORPAY_KEY_SECRET") : "fake-key-secret",
  webhookSecret: razorpayKeyId ? required("RAZORPAY_WEBHOOK_SECRET") : "fake-webhook-secret",
};

module.exports = {
  isProd,
  razorpay,
  port: Number(process.env.PORT || 4000),
  databaseUrl: required("DATABASE_URL"),
  redisUrl: required("REDIS_URL"),
  jwtSecret,
  bookingStrategy,
  holdSeconds: Number(process.env.HOLD_SECONDS || 600),           // seats are held 10 min for payment
  holdSweepSeconds: Number(process.env.HOLD_SWEEP_SECONDS || 30), // how often expired holds are released
};

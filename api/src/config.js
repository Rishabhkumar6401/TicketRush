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

// Signs the QR codes on tickets (Ed25519). 32 random bytes as hex.
const ticketSigningKey = required("TICKET_SIGNING_KEY");
if (!/^[0-9a-f]{64}$/i.test(ticketSigningKey)) {
  throw new Error("TICKET_SIGNING_KEY must be 64 hex characters. Generate one: openssl rand -hex 32");
}

// How seats are reserved. "naive" oversells on purpose (Session 5 demo).
const BOOKING_STRATEGIES = ["naive", "row_lock", "atomic", "redis_lock"];
const bookingStrategy = process.env.BOOKING_STRATEGY || "atomic";
if (!BOOKING_STRATEGIES.includes(bookingStrategy)) {
  throw new Error(`BOOKING_STRATEGY must be one of: ${BOOKING_STRATEGIES.join(", ")}`);
}

// Razorpay. Without keys (in development, or on the public demo) payments run in "fake" mode:
// no calls to Razorpay, and signatures use the local test secrets below.
// A real production install without keys refuses to start.
const isProd = process.env.NODE_ENV === "production";
const demoMode = process.env.DEMO_MODE === "true"; // public demo server: test payments, data can be reset
const razorpayKeyId = process.env.RAZORPAY_KEY_ID || "";
if (isProd && !razorpayKeyId && !demoMode) {
  throw new Error("RAZORPAY_KEY_ID is required in production (or DEMO_MODE=true for test payments)");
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
  ticketSigningKey,
  bookingStrategy,
  holdSeconds: Number(process.env.HOLD_SECONDS || 600),           // seats are held 10 min for payment
  holdSweepSeconds: Number(process.env.HOLD_SWEEP_SECONDS || 30), // how often expired holds are released
  // How many proxies (Caddy, a load balancer) sit in front of us. Then req.ip is the
  // real visitor's IP from X-Forwarded-For. Trusting more hops would let visitors fake their IP.
  trustProxy: Number(process.env.TRUST_PROXY || 0),
  demoMode,
  // Emails. In development they go to Mailpit (http://localhost:8026), nothing is really sent.
  smtpUrl: process.env.SMTP_URL || "smtp://localhost:1026",
  mailFrom: process.env.MAIL_FROM || "TicketRush <tickets@ticketrush.local>",
  // Used for links inside emails.
  appUrl: process.env.APP_URL || "http://localhost:3100",
};

// Talks to Razorpay, and checks Razorpay's signatures.
// In fake mode (no keys) nothing is sent; we return made-up ids instead.
const crypto = require("crypto");
const config = require("../config");
const { logger } = require("../logger");

const API_URL = "https://api.razorpay.com/v1";
const TIMEOUT_MS = 10_000;

async function createRazorpayOrder({ amountPaise, receipt }) {
  if (config.razorpay.fake) {
    return { id: `order_fake_${randomId()}`, amount: amountPaise, currency: "INR" };
  }
  return callRazorpay("POST", "/orders", { amount: amountPaise, currency: "INR", receipt });
}

async function refundPayment({ paymentId, amountPaise }) {
  if (config.razorpay.fake) {
    return { id: `rfnd_fake_${randomId()}`, status: "processed" };
  }
  return callRazorpay("POST", `/payments/${paymentId}/refund`, { amount: amountPaise });
}

// After checkout, the browser gets a signature: HMAC-SHA256 of "order_id|payment_id"
// with our key secret. Only Razorpay (and we) know the secret, so the browser can't fake it.
function isValidPaymentSignature({ razorpayOrderId, razorpayPaymentId, signature }) {
  const expected = hmac(config.razorpay.keySecret, `${razorpayOrderId}|${razorpayPaymentId}`);
  return safeEqual(expected, signature);
}

// Webhooks are signed over the exact raw body with the webhook secret.
// That's why we keep the raw body: re-encoding parsed JSON could change the bytes.
function isValidWebhookSignature(rawBody, signature) {
  const expected = hmac(config.razorpay.webhookSecret, rawBody);
  return safeEqual(expected, signature);
}

// ---- helpers ----

async function callRazorpay(method, path, body) {
  const auth = Buffer.from(`${config.razorpay.keyId}:${config.razorpay.keySecret}`).toString("base64");

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: { "content-type": "application/json", authorization: `Basic ${auth}` },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS), // never wait forever on a third party
  });

  const data = await res.json();
  if (!res.ok) {
    logger.error({ status: res.status, error: data.error }, "razorpay call failed");
    throw new Error(`Razorpay ${method} ${path} failed with ${res.status}`);
  }
  return data;
}

function hmac(secret, data) {
  return crypto.createHmac("sha256", secret).update(data).digest("hex");
}

// Compares in constant time, so an attacker can't guess the signature
// one character at a time by measuring how long we take to say "no".
function safeEqual(expected, given) {
  if (typeof given !== "string" || given.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(given));
}

function randomId() {
  return crypto.randomBytes(7).toString("hex");
}

module.exports = {
  createRazorpayOrder,
  refundPayment,
  isValidPaymentSignature,
  isValidWebhookSignature,
};

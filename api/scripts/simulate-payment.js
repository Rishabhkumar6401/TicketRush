// Pretends to be Razorpay, so you can test payments without a browser.
//   npm run simulate-payment -- <razorpay_order_id> <amount_paise>            -> prints a signed checkout result
//   npm run simulate-payment -- <razorpay_order_id> <amount_paise> webhook    -> sends a signed payment.captured webhook
// It signs with the secrets from .env (the fake ones if you have no Razorpay keys).
const crypto = require("crypto");
const config = require("../src/config");

const [razorpayOrderId, amount, mode] = process.argv.slice(2);
if (!razorpayOrderId || !amount) {
  console.log("usage: npm run simulate-payment -- <razorpay_order_id> <amount_paise> [webhook]");
  process.exit(1);
}

const paymentId = `pay_fake_${crypto.randomBytes(7).toString("hex")}`;
const hmac = (secret, data) => crypto.createHmac("sha256", secret).update(data).digest("hex");

async function main() {
  if (mode !== "webhook") {
    // What the browser would send to POST /orders/:orderId/verify-payment
    console.log(JSON.stringify({
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: paymentId,
      razorpay_signature: hmac(config.razorpay.keySecret, `${razorpayOrderId}|${paymentId}`),
    }));
    return;
  }

  const body = JSON.stringify({
    event: "payment.captured",
    payload: {
      payment: {
        entity: { id: paymentId, order_id: razorpayOrderId, amount: Number(amount), status: "captured" },
      },
    },
  });

  const res = await fetch(`http://localhost:${config.port}/webhooks/razorpay`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-razorpay-signature": hmac(config.razorpay.webhookSecret, body),
      "x-razorpay-event-id": `evt_fake_${crypto.randomBytes(7).toString("hex")}`,
    },
    body,
  });
  console.log(res.status, await res.text());
}

main();

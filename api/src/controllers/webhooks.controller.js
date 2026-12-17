const webhookService = require("../services/webhooks.service");

// Answer 200 fast. Any other answer makes Razorpay retry later.
async function razorpay(req, res) {
  const result = await webhookService.handleRazorpayWebhook({
    rawBody: req.rawBody,
    signature: req.get("x-razorpay-signature"),
    eventId: req.get("x-razorpay-event-id"),
  });
  res.json({ ok: true, result });
}

module.exports = { razorpay };

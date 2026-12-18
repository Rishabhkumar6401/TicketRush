// Razorpay calls POST /webhooks/razorpay when something happens to a payment.
// Anyone on the internet can call that URL, so we only trust a request whose
// signature matches our webhook secret.
const crypto = require("crypto");
const { pool } = require("../db");
const { logger } = require("../logger");
const { confirmPayment } = require("./payments.service");
const { queueRefundEmail } = require("../queues");
const { isValidWebhookSignature } = require("../helpers/razorpay");
const { badRequest } = require("../helpers/errors");

async function handleRazorpayWebhook({ rawBody, signature, eventId }) {
  if (!rawBody || !isValidWebhookSignature(rawBody, signature)) {
    throw badRequest("Invalid webhook signature", "INVALID_SIGNATURE");
  }
  const event = JSON.parse(rawBody);

  // Razorpay retries until we answer 200, so the same event can come many times.
  // Saving its id first lets us skip the repeats.
  const id = eventId || crypto.createHash("sha256").update(rawBody).digest("hex");
  const { rowCount } = await pool.query(
    `INSERT INTO webhook_events (id, event_type) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING`,
    [id, event.event],
  );
  if (rowCount === 0) return "duplicate";

  try {
    return await processEvent(event);
  } catch (err) {
    // Forget the event, so Razorpay's next retry runs it again.
    await pool.query(`DELETE FROM webhook_events WHERE id = $1`, [id]);
    throw err;
  }
}

async function processEvent(event) {
  switch (event.event) {
    // Razorpay sends both for one payment; the second one finds the order already paid.
    case "payment.captured":
    case "order.paid": {
      const payment = event.payload.payment.entity;
      return confirmPayment({
        razorpayOrderId: payment.order_id,
        razorpayPaymentId: payment.id,
        amountPaise: payment.amount,
      });
    }

    case "refund.processed": {
      const refund = event.payload.refund.entity;
      const { rows } = await pool.query(
        `
        UPDATE orders
        SET status = 'refunded', razorpay_refund_id = $2, refunded_at = coalesce(refunded_at, now())
        WHERE razorpay_payment_id = $1 AND status = 'refund_pending'
        RETURNING id
        `,
        [refund.payment_id, refund.id],
      );
      if (rows[0]) await queueRefundEmail(rows[0].id);
      return "refund_recorded";
    }

    case "refund.failed": {
      const refund = event.payload.refund.entity;
      logger.error({ paymentId: refund.payment_id, refundId: refund.id }, "razorpay refund failed");
      return "refund_failed_logged";
    }

    default:
      return "ignored";
  }
}

module.exports = { handleRazorpayWebhook };

// Runs refund jobs: asks Razorpay to send the money back.
// If Razorpay is down, refundPayment throws and BullMQ retries the job later (see queues.js).
const { pool } = require("../db");
const { refundPayment } = require("../helpers/razorpay");
const { queueRefundEmail } = require("../queues");

async function processRefundJob(job) {
  const { orderId } = job.data;

  const { rows } = await pool.query(
    `SELECT id, razorpay_payment_id, amount_paise FROM orders WHERE id = $1 AND status = 'refund_pending'`,
    [orderId],
  );
  const order = rows[0];
  if (!order) return "not_pending"; // already refunded, maybe by Razorpay's webhook

  // Free orders have no payment to refund.
  const refund = order.razorpay_payment_id && order.amount_paise > 0
    ? await refundPayment({ paymentId: order.razorpay_payment_id, amountPaise: order.amount_paise })
    : null;

  await pool.query(
    `
    UPDATE orders
    SET status = 'refunded', razorpay_refund_id = $2, refunded_at = now()
    WHERE id = $1 AND status = 'refund_pending'
    `,
    [order.id, refund ? refund.id : null],
  );
  await queueRefundEmail(order.id);
  return "refunded";
}

module.exports = { processRefundJob };

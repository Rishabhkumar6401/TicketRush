const { z } = require("zod");

// What Razorpay checkout gives the browser after a successful payment.
const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().min(1).max(100),
  razorpay_payment_id: z.string().min(1).max(100),
  razorpay_signature: z.string().min(1).max(200),
});

const orgOrderParams = z.object({
  orgId: z.uuid(),
  orderId: z.uuid(),
});

module.exports = { verifyPaymentSchema, orgOrderParams };

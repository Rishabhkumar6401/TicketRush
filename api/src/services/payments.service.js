// Paying for an order with Razorpay.
//
// The flow:
//   1. startPayment: we create a Razorpay order for the exact amount, the browser opens checkout.
//   2. The buyer pays. Razorpay tells us twice, and either one is enough:
//      - the browser sends us the payment signature (verifyPayment)
//      - Razorpay's server calls our webhook (webhooks.service.js)
//   3. confirmPayment marks the order paid and issues its tickets. It's safe to run any number of times.
//   4. After that, a background job emails the tickets (queues.js, workers/emails.js).
const crypto = require("crypto");
const config = require("../config");
const { pool, withTransaction } = require("../db");
const { logger } = require("../logger");
const { getOrder } = require("./orders.service");
const { findEventOrFail } = require("./events.service");
const { releaseSeats } = require("./seats.service");
const { issueTickets, voidOrderTickets } = require("./tickets.service");
const { queueTicketEmail, queueRefund } = require("../queues");
const { createRazorpayOrder, isValidPaymentSignature } = require("../helpers/razorpay");
const { badRequest, conflict, notFound } = require("../helpers/errors");

async function startPayment(userId, orderId) {
  let order = await getOrder(userId, orderId);

  if (order.status !== "held") {
    throw conflict(`This order is ${order.status}`, "ORDER_NOT_HELD");
  }
  if (new Date(order.hold_expires_at) <= new Date()) {
    throw conflict("Your hold has expired. Please book again", "HOLD_EXPIRED");
  }

  // Free tickets: nothing to pay.
  if (order.amount_paise === 0) {
    await withTransaction(async (db) => {
      const { rowCount } = await db.query(
        `UPDATE orders SET status = 'paid', paid_at = now() WHERE id = $1 AND status = 'held'`,
        [order.id],
      );
      if (rowCount > 0) await issueTickets(order.id, db);
    });
    await queueTicketEmail(order.id);
    return { order: await getOrder(userId, orderId), checkout: null };
  }

  // Clicking "Pay" twice must reuse the same Razorpay order, not make a new one.
  if (!order.razorpay_order_id) {
    // The HTTP call happens OUTSIDE any transaction: never keep a DB connection busy
    // while waiting on a third party.
    const razorpayOrder = await createRazorpayOrder({ amountPaise: order.amount_paise, receipt: order.id });

    // If two clicks raced, only the first one is saved. The other Razorpay order is never used.
    await pool.query(
      `UPDATE orders SET razorpay_order_id = $2 WHERE id = $1 AND razorpay_order_id IS NULL`,
      [order.id, razorpayOrder.id],
    );
    order = await getOrder(userId, orderId);
  }

  return {
    order,
    checkout: {
      fake: config.razorpay.fake, // true: the web app shows its test checkout instead of Razorpay
      key_id: config.razorpay.keyId,
      razorpay_order_id: order.razorpay_order_id,
      amount_paise: order.amount_paise,
      currency: "INR",
    },
  };
}

// Called by the browser after checkout, with what Razorpay gave it.
async function verifyPayment(userId, orderId, payment) {
  const order = await getOrder(userId, orderId);

  if (order.razorpay_order_id !== payment.razorpay_order_id) {
    throw badRequest("This payment is for a different order", "ORDER_MISMATCH");
  }

  const signatureOk = isValidPaymentSignature({
    razorpayOrderId: payment.razorpay_order_id,
    razorpayPaymentId: payment.razorpay_payment_id,
    signature: payment.razorpay_signature,
  });
  if (!signatureOk) {
    throw badRequest("Payment signature is not valid", "INVALID_SIGNATURE");
  }

  await confirmPayment({
    razorpayOrderId: payment.razorpay_order_id,
    razorpayPaymentId: payment.razorpay_payment_id,
  });
  return getOrder(userId, orderId);
}

// Marks the order paid. Runs from the browser AND the webhook, maybe several times,
// maybe at the same moment, so it must be safe to repeat.
// amountPaise is only known from the webhook; when given, it must match.
async function confirmPayment({ razorpayOrderId, razorpayPaymentId, amountPaise }) {
  const outcome = await withTransaction(async (db) => {
    // FOR UPDATE: if the browser and the webhook arrive together, the second one waits here,
    // then sees the order is already paid.
    const { rows } = await db.query(
      `
      SELECT o.id, o.ticket_type_id, o.quantity, o.amount_paise, o.status, e.status AS event_status
      FROM orders o
      JOIN events e ON e.id = o.event_id
      WHERE o.razorpay_order_id = $1
      FOR UPDATE OF o
      `,
      [razorpayOrderId],
    );
    const order = rows[0];

    if (!order) return { result: "unknown_order" };
    if (amountPaise !== undefined && amountPaise !== order.amount_paise) {
      return { result: "amount_mismatch", order };
    }
    if (["paid", "refund_pending", "refunded"].includes(order.status)) {
      return { result: "already_handled", order };
    }

    // The event was cancelled while the buyer was paying: there is nothing to give them.
    if (order.event_status !== "published") {
      await markForRefund(order.id, razorpayPaymentId, db);
      return { result: "late_payment_refund", order };
    }

    // The money came in after the hold ended (slow bank, buyer left checkout open).
    // Its seats were already given back, so try to take them again.
    if (order.status === "expired" || order.status === "cancelled") {
      const { rowCount } = await db.query(
        `
        UPDATE ticket_types
        SET reserved = reserved + $2
        WHERE id = $1
          AND reserved + $2 <= capacity
        `,
        [order.ticket_type_id, order.quantity],
      );

      // No seats left: the buyer paid for nothing, so the money must go back.
      if (rowCount === 0) {
        await markForRefund(order.id, razorpayPaymentId, db);
        return { result: "late_payment_refund", order };
      }
    }

    await db.query(
      `UPDATE orders SET status = 'paid', razorpay_payment_id = $2, paid_at = now() WHERE id = $1`,
      [order.id, razorpayPaymentId],
    );
    await issueTickets(order.id, db);
    return { result: order.status === "held" ? "paid" : "late_payment_paid", order };
  });

  if (outcome.result === "unknown_order" || outcome.result === "amount_mismatch") {
    logger.error({ razorpayOrderId, razorpayPaymentId, amountPaise, result: outcome.result }, "payment not applied");
  }
  // Jobs are added after COMMIT, so a worker never picks up an order that isn't saved yet.
  if (outcome.result === "paid" || outcome.result === "late_payment_paid") {
    await queueTicketEmail(outcome.order.id);
  }
  if (outcome.result === "late_payment_refund") {
    await queueRefund(outcome.order.id);
  }
  return outcome.result;
}

// Fake mode only (no Razorpay keys, local development): the web app's test checkout
// calls this instead of opening Razorpay. It pays exactly like a real captured payment.
async function completeFakePayment(userId, orderId) {
  if (!config.razorpay.fake) {
    throw notFound("Route not found", "ROUTE_NOT_FOUND");
  }
  const order = await getOrder(userId, orderId);
  if (!order.razorpay_order_id) {
    throw conflict("Start the payment first", "PAYMENT_NOT_STARTED");
  }

  await confirmPayment({
    razorpayOrderId: order.razorpay_order_id,
    razorpayPaymentId: `pay_fake_${crypto.randomBytes(7).toString("hex")}`,
    amountPaise: order.amount_paise,
  });
  return getOrder(userId, orderId);
}

// An organizer (owner) refunds a paid order. The seats go back on sale,
// the tickets stop working, and a background job sends the money back.
async function refundByOrganizer(orgId, orderId) {
  await withTransaction(async (db) => {
    // The join on events makes sure the order belongs to THIS org's event.
    const { rows } = await db.query(
      `
      UPDATE orders o
      SET status = 'refund_pending'
      FROM events e
      WHERE o.id = $1
        AND o.event_id = e.id
        AND e.org_id = $2
        AND o.status = 'paid'
      RETURNING o.ticket_type_id, o.quantity
      `,
      [orderId, orgId],
    );

    if (!rows[0]) {
      const order = await findOrgOrder(orgId, orderId, db);
      throw conflict(`This order is ${order.status} and can't be refunded`, "ORDER_NOT_PAID");
    }

    await releaseSeats(rows[0].ticket_type_id, rows[0].quantity, db);
    await voidOrderTickets(orderId, db);
  });

  await queueRefund(orderId);
  return findOrgOrder(orgId, orderId);
}

async function listEventOrders(orgId, eventId) {
  const event = await findEventOrFail(orgId, eventId);
  const { rows } = await pool.query(
    `
    SELECT o.id, o.quantity, o.amount_paise, o.status, o.paid_at, o.refunded_at, o.created_at,
           t.name AS ticket_type_name, u.name AS buyer_name, u.email AS buyer_email
    FROM orders o
    JOIN ticket_types t ON t.id = o.ticket_type_id
    JOIN users u ON u.id = o.user_id
    WHERE o.event_id = $1
    ORDER BY o.created_at DESC
    LIMIT 500
    `,
    [event.id],
  );
  return rows;
}

// ---- helpers ----

async function markForRefund(orderId, razorpayPaymentId, db) {
  await db.query(
    `UPDATE orders SET status = 'refund_pending', razorpay_payment_id = $2 WHERE id = $1`,
    [orderId, razorpayPaymentId],
  );
}

async function findOrgOrder(orgId, orderId, db = pool) {
  const { rows } = await db.query(
    `
    SELECT o.id, o.quantity, o.amount_paise, o.status, o.paid_at, o.refunded_at, o.razorpay_refund_id
    FROM orders o
    JOIN events e ON e.id = o.event_id
    WHERE o.id = $1 AND e.org_id = $2
    `,
    [orderId, orgId],
  );
  if (!rows[0]) {
    throw notFound("Order not found", "ORDER_NOT_FOUND");
  }
  return rows[0];
}

module.exports = {
  startPayment,
  verifyPayment,
  confirmPayment,
  completeFakePayment,
  refundByOrganizer,
  listEventOrders,
};

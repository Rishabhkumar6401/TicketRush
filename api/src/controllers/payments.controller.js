const paymentService = require("../services/payments.service");
const { validateInput } = require("../helpers/validateInput");
const { orderParams } = require("../validators/orders.validator");
const { eventParams } = require("../validators/events.validator");
const { verifyPaymentSchema, orgOrderParams } = require("../validators/payments.validator");

// ---- buyer ----

async function start(req, res) {
  const { orderId } = validateInput(orderParams, req.params);
  const result = await paymentService.startPayment(req.user.id, orderId);
  res.json(result);
}

async function verify(req, res) {
  const { orderId } = validateInput(orderParams, req.params);
  const payment = validateInput(verifyPaymentSchema, req.body);
  const order = await paymentService.verifyPayment(req.user.id, orderId, payment);
  res.json({ order });
}

async function fakePay(req, res) {
  const { orderId } = validateInput(orderParams, req.params);
  const order = await paymentService.completeFakePayment(req.user.id, orderId);
  res.json({ order });
}

// ---- organizer ----

async function listEventOrders(req, res) {
  const { orgId, eventId } = validateInput(eventParams, req.params);
  const orders = await paymentService.listEventOrders(orgId, eventId);
  res.json({ orders });
}

async function refund(req, res) {
  const { orgId, orderId } = validateInput(orgOrderParams, req.params);
  const order = await paymentService.refundByOrganizer(orgId, orderId);
  res.json({ order });
}

module.exports = { start, verify, fakePay, listEventOrders, refund };

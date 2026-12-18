const orderService = require("../services/orders.service");
const { validateInput } = require("../helpers/validateInput");
const { createOrderSchema, orderParams } = require("../validators/orders.validator");

async function create(req, res) {
  const data = validateInput(createOrderSchema, req.body);
  const order = await orderService.createOrder(req.user.id, data);
  res.status(201).json({ order });
}

async function listMine(req, res) {
  const orders = await orderService.listMyOrders(req.user.id);
  res.json({ orders });
}

async function show(req, res) {
  const { orderId } = validateInput(orderParams, req.params);
  const order = await orderService.getOrderDetails(req.user.id, orderId);
  res.json({ order });
}

async function cancel(req, res) {
  const { orderId } = validateInput(orderParams, req.params);
  const order = await orderService.cancelOrder(req.user.id, orderId);
  res.json({ order });
}

module.exports = { create, listMine, show, cancel };

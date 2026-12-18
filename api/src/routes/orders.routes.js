const express = require("express");
const { auth } = require("../middlewares/auth");
const { idempotency } = require("../middlewares/idempotency");
const orderController = require("../controllers/orders.controller");
const paymentController = require("../controllers/payments.controller");

const router = express.Router();

router.post("/orders", [auth, idempotency], orderController.create);
router.get("/orders", [auth], orderController.listMine);
router.get("/orders/:orderId", [auth], orderController.show);
router.post("/orders/:orderId/cancel", [auth], orderController.cancel);

// Payment
router.post("/orders/:orderId/pay", [auth], paymentController.start);
router.post("/orders/:orderId/verify-payment", [auth], paymentController.verify);
router.post("/orders/:orderId/fake-payment", [auth], paymentController.fakePay); // development only

module.exports = router;

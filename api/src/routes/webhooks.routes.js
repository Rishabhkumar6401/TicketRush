// No login: Razorpay calls these. The signature check is the "login".
const express = require("express");
const webhookController = require("../controllers/webhooks.controller");

const router = express.Router();

router.post("/webhooks/razorpay", webhookController.razorpay);

module.exports = router;

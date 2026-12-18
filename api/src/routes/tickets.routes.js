const express = require("express");
const { auth } = require("../middlewares/auth");
const ticketController = require("../controllers/tickets.controller");

const router = express.Router();

router.get("/tickets", [auth], ticketController.listMine);
router.get("/tickets/public-key", ticketController.publicKey);

module.exports = router;

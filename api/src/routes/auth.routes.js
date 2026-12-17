const express = require("express");
const { auth } = require("../middlewares/auth");
const authController = require("../controllers/auth.controller");

const router = express.Router();

router.post("/auth/signup", authController.signup);
router.post("/auth/login", authController.login);
router.post("/auth/refresh", authController.refresh);
router.post("/auth/logout", authController.logout);

router.get("/me", [auth], authController.me);

module.exports = router;

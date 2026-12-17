// No login needed.
const express = require("express");
const healthController = require("../controllers/health.controller");
const publicController = require("../controllers/public.controller");

const router = express.Router();

router.get("/health", healthController.health);

router.get("/public/orgs/:orgSlug/events", publicController.listEvents);
router.get("/public/orgs/:orgSlug/events/:eventSlug", publicController.showEvent);

module.exports = router;

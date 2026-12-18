const express = require("express");

const router = express.Router();

router.use(require("./public.routes"));
router.use(require("./auth.routes"));
router.use(require("./orgs.routes"));
router.use(require("./events.routes"));
router.use(require("./orders.routes"));
router.use(require("./tickets.routes"));
router.use(require("./webhooks.routes"));

module.exports = router;

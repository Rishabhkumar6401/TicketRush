const express = require("express");
const { auth } = require("../middlewares/auth");
const { isOrgMember, canEditOrg, isOrgOwner } = require("../middlewares/orgAccess");
const eventController = require("../controllers/events.controller");
const ticketTypeController = require("../controllers/ticketTypes.controller");
const paymentController = require("../controllers/payments.controller");

const router = express.Router();

// Events
router.post("/orgs/:orgId/events", [auth, canEditOrg], eventController.create);
router.get("/orgs/:orgId/events", [auth, isOrgMember], eventController.list);
router.get("/orgs/:orgId/events/:eventId", [auth, isOrgMember], eventController.show);
router.get("/orgs/:orgId/events/:eventId/stats", [auth, isOrgMember], eventController.stats);
router.patch("/orgs/:orgId/events/:eventId", [auth, canEditOrg], eventController.update);
router.post("/orgs/:orgId/events/:eventId/status", [auth, canEditOrg], eventController.changeStatus);

// Ticket types
router.post("/orgs/:orgId/events/:eventId/ticket-types", [auth, canEditOrg], ticketTypeController.create);
router.patch("/orgs/:orgId/events/:eventId/ticket-types/:ticketTypeId", [auth, canEditOrg], ticketTypeController.update);
router.delete("/orgs/:orgId/events/:eventId/ticket-types/:ticketTypeId", [auth, canEditOrg], ticketTypeController.remove);

// Orders and refunds
router.get("/orgs/:orgId/events/:eventId/orders", [auth, canEditOrg], paymentController.listEventOrders);
router.post("/orgs/:orgId/orders/:orderId/refund", [auth, isOrgOwner], paymentController.refund);

module.exports = router;

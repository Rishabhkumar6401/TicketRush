const express = require("express");
const { auth } = require("../middlewares/auth");
const { isOrgMember, isOrgOwner } = require("../middlewares/orgAccess");
const orgController = require("../controllers/orgs.controller");

const router = express.Router();

router.post("/orgs", [auth], orgController.create);
router.get("/orgs", [auth], orgController.listMine);
router.get("/orgs/:orgId", [auth, isOrgMember], orgController.show);

router.get("/orgs/:orgId/members", [auth, isOrgMember], orgController.listMembers);
router.post("/orgs/:orgId/members", [auth, isOrgOwner], orgController.addMember);
router.delete("/orgs/:orgId/members/:userId", [auth, isOrgOwner], orgController.removeMember);

module.exports = router;

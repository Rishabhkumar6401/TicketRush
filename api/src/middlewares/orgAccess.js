// Who can do what inside an organization. Use after `auth`, on routes with :orgId.
//   isOrgMember: owner, staff or scanner
//   canEditOrg:  owner or staff
//   isOrgOwner:  owner only
const { pool } = require("../db");
const { forbidden, notFound } = require("../helpers/errors");

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function allowRoles(roles) {
  return async (req, res, next) => {
    const { orgId } = req.params;
    const membership = UUID.test(orgId) ? await findMembership(orgId, req.user.id) : null;

    // Not a member gets 404, not 403, so outsiders can't tell the org exists.
    if (!membership) {
      throw notFound("Organization not found", "ORG_NOT_FOUND");
    }
    if (!roles.includes(membership.role)) {
      throw forbidden();
    }

    req.membership = membership;
    next();
  };
}

async function findMembership(orgId, userId) {
  const { rows } = await pool.query(
    `SELECT role FROM org_members WHERE org_id = $1 AND user_id = $2`,
    [orgId, userId],
  );
  return rows[0] || null;
}

const isOrgMember = allowRoles(["owner", "staff", "scanner"]);
const canEditOrg = allowRoles(["owner", "staff"]);
const isOrgOwner = allowRoles(["owner"]);

module.exports = { isOrgMember, canEditOrg, isOrgOwner };

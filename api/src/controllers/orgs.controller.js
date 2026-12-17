const orgService = require("../services/orgs.service");
const { validateInput } = require("../helpers/validateInput");
const { createOrgSchema, addMemberSchema, memberParams } = require("../validators/orgs.validator");

async function create(req, res) {
  const data = validateInput(createOrgSchema, req.body);
  const organization = await orgService.createOrg(req.user.id, data);
  res.status(201).json({ organization });
}

async function listMine(req, res) {
  const organizations = await orgService.listMyOrgs(req.user.id);
  res.json({ organizations });
}

async function show(req, res) {
  const organization = await orgService.getOrg(req.params.orgId, req.membership.role);
  res.json({ organization });
}

async function listMembers(req, res) {
  const members = await orgService.listMembers(req.params.orgId);
  res.json({ members });
}

async function addMember(req, res) {
  const data = validateInput(addMemberSchema, req.body);
  const member = await orgService.addMember(req.params.orgId, data);
  res.status(201).json({ member });
}

async function removeMember(req, res) {
  const { orgId, userId } = validateInput(memberParams, req.params);
  await orgService.removeMember(orgId, userId);
  res.status(204).end();
}

module.exports = { create, listMine, show, listMembers, addMember, removeMember };

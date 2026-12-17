const { z } = require("zod");
const { email } = require("./auth.validator");

const slug = z.string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes")
  .min(3)
  .max(40);

const createOrgSchema = z.object({
  name: z.string().trim().min(1).max(120),
  slug,
});

const addMemberSchema = z.object({
  email,
  role: z.enum(["owner", "staff", "scanner"]),
});

const memberParams = z.object({
  orgId: z.uuid(),
  userId: z.uuid(),
});

module.exports = { createOrgSchema, addMemberSchema, memberParams };

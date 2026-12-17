const { z } = require("zod");

const email = z.email().max(254).transform((value) => value.toLowerCase());

// bcrypt only reads the first 72 bytes of a password, so we refuse longer ones.
const password = z.string()
  .min(8, "At least 8 characters")
  .refine((value) => Buffer.byteLength(value) <= 72, "At most 72 bytes");

const signupSchema = z.object({
  email,
  password,
  name: z.string().trim().min(1).max(100),
});

const loginSchema = z.object({
  email,
  password: z.string().min(1).max(200),
});

module.exports = { email, signupSchema, loginSchema };

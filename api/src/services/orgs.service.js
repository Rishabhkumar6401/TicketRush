const { pool, withTransaction } = require("../db");
const { conflict, notFound } = require("../helpers/errors");

// The creator becomes the owner. Both rows are saved together, or neither is.
async function createOrg(userId, { name, slug }) {
  const org = await withTransaction(async (db) => {
    let rows;
    try {
      ({ rows } = await db.query(
        `
        INSERT INTO organizations (name, slug)
        VALUES ($1, $2)
        RETURNING id, name, slug, created_at
        `,
        [name, slug],
      ));
    } catch (err) {
      if (err.code === "23505") throw conflict("This link name is taken", "SLUG_TAKEN");
      throw err;
    }

    await db.query(
      `INSERT INTO org_members (org_id, user_id, role) VALUES ($1, $2, 'owner')`,
      [rows[0].id, userId],
    );
    return rows[0];
  });

  return { ...org, role: "owner" };
}

async function listMyOrgs(userId) {
  const { rows } = await pool.query(
    `
    SELECT o.id, o.name, o.slug, m.role
    FROM org_members m
    JOIN organizations o ON o.id = m.org_id
    WHERE m.user_id = $1
    ORDER BY o.created_at
    `,
    [userId],
  );
  return rows;
}

async function getOrg(orgId, myRole) {
  const { rows } = await pool.query(
    `SELECT id, name, slug, created_at FROM organizations WHERE id = $1`,
    [orgId],
  );
  return { ...rows[0], role: myRole };
}

async function listMembers(orgId) {
  const { rows } = await pool.query(
    `
    SELECT u.id, u.email, u.name, m.role, m.created_at AS joined_at
    FROM org_members m
    JOIN users u ON u.id = m.user_id
    WHERE m.org_id = $1
    ORDER BY m.created_at
    `,
    [orgId],
  );
  return rows;
}

// The person must already have an account. Email invites come later.
async function addMember(orgId, { email, role }) {
  const { rows: users } = await pool.query(
    `SELECT id, email, name FROM users WHERE email = $1`,
    [email],
  );
  const user = users[0];
  if (!user) {
    throw notFound("No account with this email. Ask them to sign up first", "USER_NOT_FOUND");
  }

  try {
    await pool.query(
      `INSERT INTO org_members (org_id, user_id, role) VALUES ($1, $2, $3)`,
      [orgId, user.id, role],
    );
  } catch (err) {
    if (err.code === "23505") throw conflict("Already a member", "ALREADY_MEMBER");
    throw err;
  }

  return { ...user, role };
}

// An org must always keep at least one owner.
async function removeMember(orgId, userId) {
  await withTransaction(async (db) => {
    // FOR UPDATE locks the owner rows until we finish, so two owners
    // removing each other at the same time can't leave the org with no owner.
    const { rows: owners } = await db.query(
      `
      SELECT user_id
      FROM org_members
      WHERE org_id = $1 AND role = 'owner'
      FOR UPDATE
      `,
      [orgId],
    );

    const isLastOwner = owners.length === 1 && owners[0].user_id === userId;
    if (isLastOwner) {
      throw conflict("An organization needs at least one owner", "LAST_OWNER");
    }

    const { rowCount } = await db.query(
      `DELETE FROM org_members WHERE org_id = $1 AND user_id = $2`,
      [orgId, userId],
    );
    if (rowCount === 0) {
      throw notFound("Member not found", "MEMBER_NOT_FOUND");
    }
  });
}

module.exports = { createOrg, listMyOrgs, getOrg, listMembers, addMember, removeMember };

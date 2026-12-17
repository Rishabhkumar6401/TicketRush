// Creates a test event with a small number of seats and lots of buyers,
// then saves one login token per buyer for k6 to use.
//   node --env-file=../.env seed.js <buyers> <seats>
const fs = require("fs");
const path = require("path");
const { pool } = require("../api/src/db");
const { signAccessToken } = require("../api/src/helpers/tokens");

const BUYERS = Number(process.argv[2] || 2000);
const SEATS = Number(process.argv[3] || 100);
const ORG_SLUG = "loadtest";

async function seed() {
  // Start clean: deleting the org also deletes its events, ticket types and orders.
  await pool.query(`DELETE FROM organizations WHERE slug = $1`, [ORG_SLUG]);
  await pool.query(`DELETE FROM users WHERE email LIKE 'buyer-%@loadtest.local'`);

  const { rows: [org] } = await pool.query(
    `INSERT INTO organizations (name, slug) VALUES ('Load Test Fest', $1) RETURNING id`,
    [ORG_SLUG],
  );

  const { rows: [event] } = await pool.query(
    `
    INSERT INTO events (org_id, title, slug, starts_at, ends_at, status)
    VALUES ($1, 'Fest Pass Drop', 'pass-drop', now() + interval '30 days', now() + interval '31 days', 'published')
    RETURNING id
    `,
    [org.id],
  );

  const { rows: [ticketType] } = await pool.query(
    `
    INSERT INTO ticket_types (event_id, name, price_paise, capacity)
    VALUES ($1, 'Fest Pass', 49900, $2)
    RETURNING id
    `,
    [event.id, SEATS],
  );

  // Buyers never log in during the test, so the password hash can be anything.
  const { rows: buyers } = await pool.query(
    `
    INSERT INTO users (email, password_hash, name)
    SELECT 'buyer-' || n || '@loadtest.local', 'not-used', 'Buyer ' || n
    FROM generate_series(1, $1) AS n
    RETURNING id
    `,
    [BUYERS],
  );

  const data = {
    ticketTypeId: ticketType.id,
    seats: SEATS,
    tokens: buyers.map((buyer) => signAccessToken(buyer.id)),
  };
  fs.writeFileSync(path.join(__dirname, "data.json"), JSON.stringify(data));
  console.log(`seeded: ${SEATS} seats, ${BUYERS} buyers`);
}

seed()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());

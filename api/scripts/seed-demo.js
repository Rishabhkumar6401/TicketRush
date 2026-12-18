// Fills the database with a demo org, events, accounts and two weeks of past sales,
// so visitors can try everything and the organizer dashboard has real numbers.
//   npm run seed-demo              -> adds the demo data (only if it isn't there yet)
//   npm run seed-demo -- --reset   -> DELETES ALL DATA, then adds the demo data again
// --reset only runs when DEMO_MODE=true, so it can never wipe a real install by mistake.
// Accounts, org and events go through the same services as the API, so they follow the same rules.
const bcrypt = require("bcrypt");
const config = require("../src/config");
const { pool, withTransaction } = require("../src/db");
const { redis } = require("../src/redis");
const { closeQueues } = require("../src/queues");
const authService = require("../src/services/auth.service");
const orgsService = require("../src/services/orgs.service");
const eventsService = require("../src/services/events.service");
const ticketTypesService = require("../src/services/ticketTypes.service");
const { issueTickets } = require("../src/services/tickets.service");

const DEMO_ORG = { name: "Demo College Fest", slug: "demo-fest" };
const DEMO_PASSWORD = "rush-demo-2027";
const DEMO_ACCOUNTS = [
  { email: "organizer@example.com", name: "Demo Organizer", role: "owner" },
  { email: "staff@example.com", name: "Demo Staff", role: "staff" },
  { email: "buyer@example.com", name: "Demo Buyer", role: null },
];

// Dates are relative to today, so after every reset the events are still in the future.
// pastSales = tickets already sold per ticket type, spread over the last two weeks.
const DEMO_EVENTS = [
  {
    title: "Spring Fest 2027: Day Pass",
    slug: "spring-fest",
    description: "Talks, workshops, food stalls and the main stage, all day. The flash drop has only a few seats: try to grab one.",
    venue: "Main Campus Ground",
    coverImageUrl: "/images/crowd-hands.webp",
    startsInDays: 30,
    startHour: 10,
    hours: 12,
    publish: true,
    ticketTypes: [
      { name: "Talks only", price_paise: 0, capacity: 300, pastSales: 96 },
      { name: "Flash drop", price_paise: 4900, capacity: 20, pastSales: 17 },
      { name: "General pass", price_paise: 19900, capacity: 500, pastSales: 212 },
      { name: "VIP pass", price_paise: 99900, capacity: 50, pastSales: 31 },
    ],
  },
  {
    title: "Night Concert",
    slug: "night-concert",
    description: "Live bands under the open sky. Fan pit sales open 2 days from now; seated tickets are on sale already.",
    venue: "Open Air Theatre",
    coverImageUrl: "/images/lasers.webp",
    startsInDays: 40,
    startHour: 19,
    hours: 4,
    publish: true,
    ticketTypes: [
      { name: "Seated", price_paise: 29900, capacity: 200, pastSales: 118 },
      { name: "Fan pit", price_paise: 49900, capacity: 100, salesOpenInDays: 2 },
    ],
  },
  {
    title: "Code Rush Hackathon",
    slug: "code-rush",
    description: "48 hours, teams of up to 4, mentors on call and pizza at 3 AM. Bring a laptop and an idea.",
    venue: "Innovation Lab, Block C",
    coverImageUrl: null, // no image: the web app draws a generated cover
    startsInDays: 21,
    startHour: 9,
    hours: 48,
    publish: true,
    ticketTypes: [
      { name: "Hacker", price_paise: 0, capacity: 120, pastSales: 74 },
      { name: "Hacker + swag kit", price_paise: 39900, capacity: 40, pastSales: 22 },
    ],
  },
  {
    title: "Alumni Meet",
    slug: "alumni-meet",
    description: "Still a draft: only the organizer team can see it.",
    venue: "Auditorium",
    coverImageUrl: "/images/auditorium.webp",
    startsInDays: 60,
    startHour: 11,
    hours: 5,
    publish: false,
    ticketTypes: [
      { name: "Alumni pass", price_paise: 0, capacity: 150 },
    ],
  },
];

const PAST_BUYERS = 80;           // fan1@example.com ... fan80@example.com
const SALES_DAYS = 14;            // past sales are spread over this many days
const SEED_CLIENT = { userAgent: "seed-demo", ip: null };
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const IST_OFFSET_MS = 5.5 * HOUR_MS;

async function main() {
  const reset = process.argv.includes("--reset");
  if (reset && !config.demoMode) {
    throw new Error("--reset deletes ALL data, so it only runs when DEMO_MODE=true");
  }

  await redis.connect();

  if (reset) {
    await deleteEverything();
  } else if (await demoOrgExists()) {
    console.log("demo data is already there (use --reset on the demo server to start over)");
    return;
  }

  await createDemoData();
  console.log(`demo data ready. Log in with any of these, password "${DEMO_PASSWORD}":`);
  for (const account of DEMO_ACCOUNTS) {
    console.log(`  ${account.email} (${account.role || "buyer"})`);
  }
}

async function createDemoData() {
  const users = {};
  for (const account of DEMO_ACCOUNTS) {
    const { user } = await authService.signup(
      { email: account.email, password: DEMO_PASSWORD, name: account.name },
      SEED_CLIENT,
    );
    users[account.email] = user;
  }

  const owner = DEMO_ACCOUNTS.find((account) => account.role === "owner");
  const org = await orgsService.createOrg(users[owner.email].id, DEMO_ORG);

  for (const account of DEMO_ACCOUNTS) {
    if (account.role && account.role !== "owner") {
      await orgsService.addMember(org.id, { email: account.email, role: account.role });
    }
  }

  const buyerIds = await createPastBuyers();
  for (const demoEvent of DEMO_EVENTS) {
    await createEvent(org.id, demoEvent, buyerIds);
  }
}

async function createEvent(orgId, demoEvent, buyerIds) {
  const startsAt = dateInIst(demoEvent.startsInDays, demoEvent.startHour);
  const event = await eventsService.createEvent(orgId, {
    title: demoEvent.title,
    slug: demoEvent.slug,
    description: demoEvent.description,
    venue: demoEvent.venue,
    cover_image_url: demoEvent.coverImageUrl,
    starts_at: startsAt,
    ends_at: new Date(startsAt.getTime() + demoEvent.hours * HOUR_MS),
  });

  for (const demoTicketType of demoEvent.ticketTypes) {
    const ticketType = await ticketTypesService.createTicketType(orgId, event.id, {
      name: demoTicketType.name,
      price_paise: demoTicketType.price_paise,
      capacity: demoTicketType.capacity,
      sales_start_at: demoTicketType.salesOpenInDays ? dateInIst(demoTicketType.salesOpenInDays, 10) : null,
    });
    if (demoTicketType.pastSales) {
      await addPastSales(ticketType, demoTicketType.pastSales, buyerIds);
    }
  }

  if (demoEvent.publish) {
    await eventsService.changeStatus(orgId, event.id, "published");
  }
}

// Demo buyers for the past sales. They share one password hash: hashing 80 times would take 16 s.
async function createPastBuyers() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
  const ids = [];
  for (let i = 1; i <= PAST_BUYERS; i++) {
    const { rows } = await pool.query(
      `INSERT INTO users (email, password_hash, name) VALUES ($1, $2, $3) RETURNING id`,
      [`fan${i}@example.com`, passwordHash, `Fan ${i}`],
    );
    ids.push(rows[0].id);
  }
  return ids;
}

// Paid orders of 1 to 3 tickets, more of them in the last few days (sales pick up near the event).
// Saved directly, like orders that were paid in the past; each one gets its tickets.
async function addPastSales(ticketType, ticketsToSell, buyerIds) {
  await withTransaction(async (db) => {
    let sold = 0;
    let buyer = 0;
    while (sold < ticketsToSell) {
      const quantity = Math.min(1 + Math.floor(Math.random() * 3), ticketsToSell - sold);
      const daysAgo = SALES_DAYS * Math.random() ** 1.6; // skewed toward recent days
      const paidAt = new Date(Date.now() - daysAgo * DAY_MS);

      const { rows } = await db.query(
        `
        INSERT INTO orders (user_id, event_id, ticket_type_id, quantity, amount_paise, status,
                            hold_expires_at, paid_at, tickets_emailed_at, created_at)
        VALUES ($1, $2, $3, $4, $5, 'paid', $6, $6, $6, $6)
        RETURNING id
        `,
        [buyerIds[buyer % buyerIds.length], ticketType.event_id, ticketType.id, quantity, ticketType.price_paise * quantity, paidAt],
      );
      await issueTickets(rows[0].id, db);

      sold += quantity;
      buyer++;
    }

    await db.query(`UPDATE ticket_types SET reserved = reserved + $2 WHERE id = $1`, [ticketType.id, ticketsToSell]);
  });
}

// Empties every table except the migrations list, and the Redis cache.
async function deleteEverything() {
  const { rows } = await pool.query(
    `SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> 'schema_migrations'`,
  );
  const tables = rows.map((row) => `"${row.tablename}"`).join(", ");
  await pool.query(`TRUNCATE ${tables} CASCADE`);
  await redis.flushDb();
  console.log("deleted all data");
}

async function demoOrgExists() {
  const { rows } = await pool.query(`SELECT 1 FROM organizations WHERE slug = $1`, [DEMO_ORG.slug]);
  return rows.length > 0;
}

// "30 days from now at 10:00 India time"
function dateInIst(daysFromNow, hour) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysFromNow);
  date.setUTCHours(hour, 0, 0, 0);
  return new Date(date.getTime() - IST_OFFSET_MS);
}

main()
  .catch((err) => {
    console.error("seed failed:", err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
    await redis.quit().catch(() => {});
    await closeQueues().catch(() => {});
  });

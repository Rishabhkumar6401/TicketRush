// Every query here has "org_id = ...". Without it, someone could change the
// event id in the URL and edit another org's event (an IDOR bug).
const { pool } = require("../db");
const { buildUpdate } = require("../helpers/buildUpdate");
const { clearCache } = require("../helpers/cache");
const { publicEventKey, publicEventListKey } = require("../helpers/cacheKeys");
const { badRequest, conflict, notFound } = require("../helpers/errors");
const { EVENT_EDITABLE_COLUMNS } = require("../validators/events.validator");

const EVENT_COLUMNS = "id, org_id, title, slug, description, venue, starts_at, ends_at, status, created_at";

// Which status can change to which:
//   draft     -> published or cancelled
//   published -> cancelled
//   cancelled -> nothing (final)
const NEXT_STATUSES = {
  draft: ["published", "cancelled"],
  published: ["cancelled"],
  cancelled: [],
};

async function createEvent(orgId, event) {
  try {
    const { rows } = await pool.query(
      `
      INSERT INTO events (org_id, title, slug, description, venue, starts_at, ends_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING ${EVENT_COLUMNS}
      `,
      [orgId, event.title, event.slug, event.description, event.venue, event.starts_at, event.ends_at],
    );
    return rows[0];
  } catch (err) {
    if (err.code === "23505") throw conflict("An event with this link name already exists", "SLUG_TAKEN");
    throw err;
  }
}

async function listEvents(orgId) {
  const { rows } = await pool.query(
    `
    SELECT ${EVENT_COLUMNS}
    FROM events
    WHERE org_id = $1
    ORDER BY starts_at DESC
    `,
    [orgId],
  );
  return rows;
}

async function getEvent(orgId, eventId) {
  const event = await findEventOrFail(orgId, eventId);

  const { rows: ticketTypes } = await pool.query(
    `
    SELECT id, event_id, name, price_paise, capacity, reserved, sales_start_at, sales_end_at, created_at
    FROM ticket_types
    WHERE event_id = $1
    ORDER BY price_paise, created_at
    `,
    [event.id],
  );

  return { ...event, ticket_types: ticketTypes };
}

async function updateEvent(orgId, eventId, changes) {
  const event = await findEventOrFail(orgId, eventId);
  if (event.status === "cancelled") {
    throw conflict("A cancelled event can't be edited", "EVENT_CANCELLED");
  }

  const startsAt = changes.starts_at ?? event.starts_at;
  const endsAt = changes.ends_at ?? event.ends_at;
  if (new Date(endsAt) <= new Date(startsAt)) {
    throw badRequest("Must end after it starts");
  }

  // The slug may change, so get the old cache keys before saving.
  const oldKeys = await publicCacheKeys(event.id);

  const { setSql, values } = buildUpdate(changes, EVENT_EDITABLE_COLUMNS);
  let updated;
  try {
    const { rows } = await pool.query(
      `
      UPDATE events
      SET ${setSql}
      WHERE id = $${values.length + 1} AND org_id = $${values.length + 2}
      RETURNING ${EVENT_COLUMNS}
      `,
      [...values, eventId, orgId],
    );
    updated = rows[0];
  } catch (err) {
    if (err.code === "23505") throw conflict("An event with this link name already exists", "SLUG_TAKEN");
    throw err;
  }

  const newKeys = await publicCacheKeys(event.id);
  await clearCache([...oldKeys, ...newKeys]);
  return updated;
}

async function changeStatus(orgId, eventId, newStatus) {
  const event = await findEventOrFail(orgId, eventId);

  if (!NEXT_STATUSES[event.status].includes(newStatus)) {
    throw conflict(`Can't change a ${event.status} event to ${newStatus}`, "BAD_STATUS_CHANGE");
  }

  if (newStatus === "published") {
    const { rows } = await pool.query(
      `SELECT count(*)::int AS total FROM ticket_types WHERE event_id = $1`,
      [event.id],
    );
    if (rows[0].total === 0) {
      throw conflict("Add at least one ticket type before publishing", "NO_TICKET_TYPES");
    }
    if (new Date(event.starts_at) <= new Date()) {
      throw conflict("This event has already started", "EVENT_STARTED");
    }
  }

  // "AND status = $4" means: only if nobody changed the status in the meantime.
  const { rows } = await pool.query(
    `
    UPDATE events
    SET status = $1
    WHERE id = $2 AND org_id = $3 AND status = $4
    RETURNING ${EVENT_COLUMNS}
    `,
    [newStatus, event.id, orgId, event.status],
  );
  if (!rows[0]) {
    throw conflict("The event changed meanwhile, reload and try again", "STALE");
  }

  await clearPublicCache(event.id);
  return rows[0];
}

// ---- also used by ticket types ----

// The org check is inside the query, so another org's event id is just "not found".
async function findEventOrFail(orgId, eventId) {
  const { rows } = await pool.query(
    `SELECT ${EVENT_COLUMNS} FROM events WHERE id = $1 AND org_id = $2`,
    [eventId, orgId],
  );
  if (!rows[0]) {
    throw notFound("Event not found", "EVENT_NOT_FOUND");
  }
  return rows[0];
}

async function clearPublicCache(eventId) {
  await clearCache(await publicCacheKeys(eventId));
}

// The public page URLs for this event, so we can clear their cache.
async function publicCacheKeys(eventId) {
  const { rows } = await pool.query(
    `
    SELECT o.slug AS org_slug, e.slug AS event_slug
    FROM events e
    JOIN organizations o ON o.id = e.org_id
    WHERE e.id = $1
    `,
    [eventId],
  );
  if (!rows[0]) return [];

  const { org_slug: orgSlug, event_slug: eventSlug } = rows[0];
  return [publicEventKey(orgSlug, eventSlug), publicEventListKey(orgSlug)];
}

module.exports = {
  createEvent,
  listEvents,
  getEvent,
  updateEvent,
  changeStatus,
  findEventOrFail,
  clearPublicCache,
};

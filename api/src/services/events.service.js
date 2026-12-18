// Every query here has "org_id = ...". Without it, someone could change the
// event id in the URL and edit another org's event (an IDOR bug).
const { pool, withTransaction } = require("../db");
const { buildUpdate } = require("../helpers/buildUpdate");
const { clearCache } = require("../helpers/cache");
const { publicEventKey, publicEventListKey } = require("../helpers/cacheKeys");
const { badRequest, conflict, notFound } = require("../helpers/errors");
const { EVENT_EDITABLE_COLUMNS } = require("../validators/events.validator");
const { voidEventTickets } = require("./tickets.service");
const { queueRefund } = require("../queues");

const EVENT_COLUMNS = "id, org_id, title, slug, description, venue, cover_image_url, starts_at, ends_at, status, created_at";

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
      INSERT INTO events (org_id, title, slug, description, venue, cover_image_url, starts_at, ends_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING ${EVENT_COLUMNS}
      `,
      [
        orgId,
        event.title,
        event.slug,
        event.description,
        event.venue,
        event.cover_image_url ?? null,
        event.starts_at,
        event.ends_at,
      ],
    );
    return rows[0];
  } catch (err) {
    if (err.code === "23505") throw conflict("An event with this link name already exists", "SLUG_TAKEN");
    throw err;
  }
}

// Each event comes with its totals, for the dashboard cards.
async function listEvents(orgId) {
  const { rows } = await pool.query(
    `
    SELECT e.id, e.org_id, e.title, e.slug, e.description, e.venue, e.cover_image_url,
           e.starts_at, e.ends_at, e.status, e.created_at,
           coalesce(seats.capacity, 0)::int  AS capacity,
           coalesce(seats.reserved, 0)::int  AS reserved,
           coalesce(sales.sold, 0)::int      AS sold,
           coalesce(sales.revenue, 0)::int8  AS revenue_paise
    FROM events e
    LEFT JOIN LATERAL (
      SELECT sum(capacity) AS capacity, sum(reserved) AS reserved
      FROM ticket_types
      WHERE event_id = e.id
    ) seats ON true
    LEFT JOIN LATERAL (
      SELECT sum(quantity) AS sold, sum(amount_paise) AS revenue
      FROM orders
      WHERE event_id = e.id AND status = 'paid'
    ) sales ON true
    WHERE e.org_id = $1
    ORDER BY e.starts_at DESC
    `,
    [orgId],
  );
  // pg returns int8 as a string (it can be bigger than JS numbers); rupee totals fit easily.
  return rows.map((row) => ({ ...row, revenue_paise: Number(row.revenue_paise) }));
}

// Sales numbers for one event: per ticket type, and tickets sold per day.
async function getEventStats(orgId, eventId) {
  const event = await findEventOrFail(orgId, eventId);

  const { rows: ticketTypes } = await pool.query(
    `
    SELECT t.id, t.name, t.price_paise, t.capacity, t.reserved,
           coalesce(sum(o.quantity) FILTER (WHERE o.status = 'paid'), 0)::int     AS sold,
           coalesce(sum(o.quantity) FILTER (WHERE o.status = 'held'), 0)::int     AS held,
           coalesce(sum(o.amount_paise) FILTER (WHERE o.status = 'paid'), 0)::int8 AS revenue_paise
    FROM ticket_types t
    LEFT JOIN orders o ON o.ticket_type_id = t.id
    WHERE t.event_id = $1
    GROUP BY t.id
    ORDER BY t.price_paise, t.created_at
    `,
    [event.id],
  );

  const { rows: salesByDay } = await pool.query(
    `
    SELECT to_char(date_trunc('day', paid_at AT TIME ZONE 'Asia/Kolkata'), 'YYYY-MM-DD') AS day,
           sum(quantity)::int AS tickets,
           sum(amount_paise)::int8 AS revenue_paise
    FROM orders
    WHERE event_id = $1 AND status = 'paid'
    GROUP BY 1
    ORDER BY 1
    `,
    [event.id],
  );

  return {
    ticket_types: ticketTypes.map((row) => ({ ...row, revenue_paise: Number(row.revenue_paise) })),
    sales_by_day: salesByDay.map((row) => ({ ...row, revenue_paise: Number(row.revenue_paise) })),
  };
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
  if (newStatus === "cancelled") {
    return cancelEvent(orgId, event);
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

// Cancelling refunds every paid order and ends every hold, all in one transaction.
// The refunds themselves are background jobs: thousands of Razorpay calls can't run inside a request.
async function cancelEvent(orgId, event) {
  const { cancelled, refundOrderIds } = await withTransaction(async (db) => {
    const { rows } = await db.query(
      `
      UPDATE events
      SET status = 'cancelled'
      WHERE id = $1 AND org_id = $2 AND status = $3
      RETURNING ${EVENT_COLUMNS}
      `,
      [event.id, orgId, event.status],
    );
    if (!rows[0]) {
      throw conflict("The event changed meanwhile, reload and try again", "STALE");
    }

    await db.query(`UPDATE orders SET status = 'cancelled' WHERE event_id = $1 AND status = 'held'`, [event.id]);
    const { rows: refunds } = await db.query(
      `UPDATE orders SET status = 'refund_pending' WHERE event_id = $1 AND status = 'paid' RETURNING id`,
      [event.id],
    );
    await voidEventTickets(event.id, db);
    // Nothing is held or sold any more.
    await db.query(`UPDATE ticket_types SET reserved = 0 WHERE event_id = $1`, [event.id]);

    return { cancelled: rows[0], refundOrderIds: refunds.map((row) => row.id) };
  });

  for (const orderId of refundOrderIds) {
    await queueRefund(orderId);
  }
  await clearPublicCache(event.id);
  return { ...cancelled, refunds_started: refundOrderIds.length };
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
  getEventStats,
  getEvent,
  updateEvent,
  changeStatus,
  findEventOrFail,
  clearPublicCache,
};

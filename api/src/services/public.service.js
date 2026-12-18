// Public pages, no login. Only published events, cached in Redis.
const { pool } = require("../db");
const { cached } = require("../helpers/cache");
const {
  PUBLIC_CACHE_TTL,
  SEATS_LEFT_CACHE_TTL,
  publicEventKey,
  publicEventListKey,
  seatsLeftKey,
} = require("../helpers/cacheKeys");
const { notFound } = require("../helpers/errors");

// The org's public page: its name and its upcoming published events.
async function listPublicEvents(orgSlug) {
  const { value: page, hit } = await cached(publicEventListKey(orgSlug), PUBLIC_CACHE_TTL, async () => {
    const { rows: orgs } = await pool.query(`SELECT name, slug FROM organizations WHERE slug = $1`, [orgSlug]);
    if (!orgs[0]) return null; // not cached, see cached()

    const { rows: events } = await pool.query(
      `
      SELECT e.title, e.slug, e.venue, e.cover_image_url, e.starts_at, e.ends_at,
             (SELECT min(price_paise) FROM ticket_types t WHERE t.event_id = e.id) AS from_price_paise,
             (SELECT sum(capacity)::int FROM ticket_types t WHERE t.event_id = e.id) AS capacity
      FROM events e
      JOIN organizations o ON o.id = e.org_id
      WHERE o.slug = $1
        AND e.status = 'published'
        AND e.ends_at > now()
      ORDER BY e.starts_at
      `,
      [orgSlug],
    );
    return { organization: orgs[0], events };
  });

  if (!page) {
    throw notFound("Organization not found", "ORG_NOT_FOUND");
  }
  return { ...page, cacheHit: hit };
}

async function getPublicEvent(orgSlug, eventSlug) {
  const { value: event, hit } = await cached(publicEventKey(orgSlug, eventSlug), PUBLIC_CACHE_TTL, () => {
    return loadPublishedEvent(orgSlug, eventSlug);
  });

  if (!event) {
    throw notFound("Event not found", "EVENT_NOT_FOUND");
  }

  // on_sale depends on the current time, so we work it out on every request, never cache it.
  // Seats left change all the time, so they have their own 2-second cache.
  const now = new Date();
  const seatsLeft = await getSeatsLeft(event.id);
  const ticketTypes = event.ticket_types.map((ticketType) => ({
    ...ticketType,
    on_sale: isOnSale(ticketType, now),
    seats_left: seatsLeft[ticketType.id] ?? 0,
  }));

  return { event: { ...event, ticket_types: ticketTypes }, cacheHit: hit };
}

// Returns null if not found, so "not found" is never cached.
async function loadPublishedEvent(orgSlug, eventSlug) {
  const { rows } = await pool.query(
    `
    SELECT e.id, e.title, e.slug, e.description, e.venue, e.cover_image_url, e.starts_at, e.ends_at,
           o.name AS org_name, o.slug AS org_slug
    FROM events e
    JOIN organizations o ON o.id = e.org_id
    WHERE o.slug = $1
      AND e.slug = $2
      AND e.status = 'published'
    `,
    [orgSlug, eventSlug],
  );
  const event = rows[0];
  if (!event) return null;

  // What a buyer needs to see, nothing internal.
  const { rows: ticketTypes } = await pool.query(
    `
    SELECT id, name, price_paise, capacity, sales_start_at, sales_end_at
    FROM ticket_types
    WHERE event_id = $1
    ORDER BY price_paise, created_at
    `,
    [event.id],
  );

  return { ...event, ticket_types: ticketTypes };
}

// { ticketTypeId: seats left }. Even in a rush of thousands of page views per second,
// the database answers this at most once every 2 seconds.
async function getSeatsLeft(eventId) {
  const { value } = await cached(seatsLeftKey(eventId), SEATS_LEFT_CACHE_TTL, async () => {
    const { rows } = await pool.query(
      `SELECT id, capacity - reserved AS seats_left FROM ticket_types WHERE event_id = $1`,
      [eventId],
    );
    return Object.fromEntries(rows.map((row) => [row.id, row.seats_left]));
  });
  return value;
}

function isOnSale(ticketType, now) {
  const started = !ticketType.sales_start_at || new Date(ticketType.sales_start_at) <= now;
  const notEnded = !ticketType.sales_end_at || new Date(ticketType.sales_end_at) > now;
  return started && notEnded;
}

module.exports = { listPublicEvents, getPublicEvent, isOnSale };

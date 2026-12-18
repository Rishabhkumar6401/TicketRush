// Tickets: one per seat of a paid order, each with a signed QR code.
const { pool } = require("../db");
const { signTicketCode, ticketPublicKeyPem } = require("../helpers/ticketCodes");

// Creates the tickets of a paid order. Called inside the payment transaction, so an order
// is never "paid" without its tickets. Safe to run twice: UNIQUE (order_id, seat_number).
async function issueTickets(orderId, db) {
  await db.query(
    `
    INSERT INTO tickets (order_id, event_id, ticket_type_id, user_id, seat_number)
    SELECT o.id, o.event_id, o.ticket_type_id, o.user_id, seat
    FROM orders o
    CROSS JOIN generate_series(1, o.quantity) AS seat
    WHERE o.id = $1
    ON CONFLICT (order_id, seat_number) DO NOTHING
    `,
    [orderId],
  );
}

// A refunded order's tickets stop working at the gate.
async function voidOrderTickets(orderId, db) {
  await db.query(`UPDATE tickets SET status = 'void' WHERE order_id = $1`, [orderId]);
}

async function voidEventTickets(eventId, db) {
  await db.query(`UPDATE tickets SET status = 'void' WHERE event_id = $1`, [eventId]);
}

async function listMyTickets(userId) {
  const { rows } = await pool.query(
    `
    SELECT t.id, t.order_id, t.event_id, t.seat_number, t.status,
           tt.name AS ticket_type_name, tt.price_paise,
           e.title AS event_title, e.slug AS event_slug, e.venue, e.cover_image_url, e.starts_at, e.ends_at,
           e.status AS event_status, org.name AS org_name, org.slug AS org_slug,
           (SELECT count(*)::int FROM tickets same WHERE same.order_id = t.order_id) AS tickets_in_order
    FROM tickets t
    JOIN ticket_types tt ON tt.id = t.ticket_type_id
    JOIN events e ON e.id = t.event_id
    JOIN organizations org ON org.id = e.org_id
    WHERE t.user_id = $1
    ORDER BY e.starts_at, t.order_id, t.seat_number
    LIMIT 200
    `,
    [userId],
  );

  // Only working tickets get a QR code.
  return rows.map((ticket) => ({
    ...ticket,
    code: ticket.status === "valid" ? signTicketCode({ ticketId: ticket.id, eventId: ticket.event_id }) : null,
  }));
}

function getPublicKey() {
  return { algorithm: "Ed25519", public_key: ticketPublicKeyPem() };
}

module.exports = { issueTickets, voidOrderTickets, voidEventTickets, listMyTickets, getPublicKey };

// Buyer orders. An order holds seats for a few minutes; payment (S6) turns it into "paid".
const config = require("../config");
const { pool, withTransaction } = require("../db");
const { reserveSeats, releaseSeats } = require("./seats.service");
const { isOnSale } = require("./public.service");
const { conflict, notFound } = require("../helpers/errors");

const ORDER_COLUMNS = "id, event_id, ticket_type_id, quantity, amount_paise, status, hold_expires_at, razorpay_order_id, paid_at, refunded_at, created_at";

// One buyer can't hold or own more than this many tickets of one ticket type.
// Without it, one account (or a tout's script) could hold every seat for free.
const MAX_TICKETS_PER_BUYER = 10;

async function createOrder(userId, { ticket_type_id: ticketTypeId, quantity }) {
  const ticketType = await findBookableTicketType(ticketTypeId);

  // The price always comes from our database, never from the request.
  const amountPaise = ticketType.price_paise * quantity;

  const saveOrder = async (db) => {
    // Safe against parallel requests: by now the ticket type row is locked
    // (row lock / atomic) or we hold the Redis lock, so this buyer's other
    // requests wait, and each one sees the orders saved before it.
    const { rows: mine } = await db.query(
      `
      SELECT coalesce(sum(quantity), 0)::int AS tickets
      FROM orders
      WHERE user_id = $1
        AND ticket_type_id = $2
        AND status IN ('held', 'paid')
      `,
      [userId, ticketTypeId],
    );
    if (mine[0].tickets + quantity > MAX_TICKETS_PER_BUYER) {
      throw conflict(
        `You can have at most ${MAX_TICKETS_PER_BUYER} tickets of this type (you have ${mine[0].tickets})`,
        "BUYER_LIMIT",
      );
    }

    const { rows } = await db.query(
      `
      INSERT INTO orders (user_id, event_id, ticket_type_id, quantity, amount_paise, hold_expires_at)
      VALUES ($1, $2, $3, $4, $5, now() + make_interval(secs => $6))
      RETURNING ${ORDER_COLUMNS}
      `,
      [userId, ticketType.event_id, ticketTypeId, quantity, amountPaise, config.holdSeconds],
    );
    return rows[0];
  };

  return reserveSeats(ticketTypeId, quantity, saveOrder);
}

async function listMyOrders(userId) {
  const { rows } = await pool.query(
    `
    SELECT o.id, o.quantity, o.amount_paise, o.status, o.hold_expires_at, o.created_at,
           e.title AS event_title, e.starts_at AS event_starts_at, e.slug AS event_slug,
           e.cover_image_url AS event_cover_image_url, org.slug AS org_slug, t.name AS ticket_type_name
    FROM orders o
    JOIN events e ON e.id = o.event_id
    JOIN organizations org ON org.id = e.org_id
    JOIN ticket_types t ON t.id = o.ticket_type_id
    WHERE o.user_id = $1
    ORDER BY o.created_at DESC
    LIMIT 100
    `,
    [userId],
  );
  return rows;
}

// "AND user_id = $2": you can only see your own orders.
async function getOrder(userId, orderId) {
  const { rows } = await pool.query(
    `SELECT ${ORDER_COLUMNS} FROM orders WHERE id = $1 AND user_id = $2`,
    [orderId, userId],
  );
  if (!rows[0]) {
    throw notFound("Order not found", "ORDER_NOT_FOUND");
  }
  return rows[0];
}

// The order plus what the checkout page shows: event, ticket type and the org's page.
async function getOrderDetails(userId, orderId) {
  const { rows } = await pool.query(
    `
    SELECT o.id, o.event_id, o.ticket_type_id, o.quantity, o.amount_paise, o.status, o.hold_expires_at,
           o.razorpay_order_id, o.paid_at, o.refunded_at, o.created_at,
           e.title AS event_title, e.slug AS event_slug, e.venue AS event_venue,
           e.starts_at AS event_starts_at, e.cover_image_url AS event_cover_image_url,
           org.slug AS org_slug, org.name AS org_name,
           t.name AS ticket_type_name, t.price_paise
    FROM orders o
    JOIN events e ON e.id = o.event_id
    JOIN organizations org ON org.id = e.org_id
    JOIN ticket_types t ON t.id = o.ticket_type_id
    WHERE o.id = $1 AND o.user_id = $2
    `,
    [orderId, userId],
  );
  if (!rows[0]) {
    throw notFound("Order not found", "ORDER_NOT_FOUND");
  }
  return rows[0];
}

// The buyer changed their mind before paying: give the seats back.
async function cancelOrder(userId, orderId) {
  return withTransaction(async (db) => {
    // "AND status = 'held'" makes cancel and the expiry job safe together:
    // only one of them can move the order out of "held", so seats are returned once.
    const { rows } = await db.query(
      `
      UPDATE orders
      SET status = 'cancelled'
      WHERE id = $1 AND user_id = $2 AND status = 'held'
      RETURNING ${ORDER_COLUMNS}
      `,
      [orderId, userId],
    );

    if (!rows[0]) {
      const order = await getOrder(userId, orderId); // throws 404 if it isn't yours
      throw conflict(`This order is ${order.status} and can't be cancelled`, "ORDER_NOT_HELD");
    }

    await releaseSeats(rows[0].ticket_type_id, rows[0].quantity, db);
    return rows[0];
  });
}

// ---- helpers ----

async function findBookableTicketType(ticketTypeId) {
  const { rows } = await pool.query(
    `
    SELECT t.id, t.price_paise, t.sales_start_at, t.sales_end_at,
           e.id AS event_id, e.status AS event_status, e.starts_at AS event_starts_at
    FROM ticket_types t
    JOIN events e ON e.id = t.event_id
    WHERE t.id = $1
    `,
    [ticketTypeId],
  );
  const ticketType = rows[0];

  // Drafts and cancelled events look like they don't exist.
  if (!ticketType || ticketType.event_status !== "published") {
    throw notFound("Ticket type not found", "TICKET_TYPE_NOT_FOUND");
  }
  if (new Date(ticketType.event_starts_at) <= new Date()) {
    throw conflict("This event has already started", "EVENT_STARTED");
  }
  if (!isOnSale(ticketType, new Date())) {
    throw conflict("These tickets are not on sale right now", "NOT_ON_SALE");
  }
  return ticketType;
}

module.exports = { createOrder, listMyOrders, getOrder, getOrderDetails, cancelOrder };

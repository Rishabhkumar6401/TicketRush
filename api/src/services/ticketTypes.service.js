// Every query has "event_id = ...", and findEventOrFail already checked the event belongs to this org.
const { pool } = require("../db");
const { buildUpdate } = require("../helpers/buildUpdate");
const { conflict, notFound } = require("../helpers/errors");
const { TICKET_TYPE_EDITABLE_COLUMNS } = require("../validators/events.validator");
const { findEventOrFail, clearPublicCache } = require("./events.service");

const TICKET_TYPE_COLUMNS = "id, event_id, name, price_paise, capacity, reserved, sales_start_at, sales_end_at, created_at";

async function createTicketType(orgId, eventId, ticketType) {
  const event = await findEventOrFail(orgId, eventId);
  if (event.status === "cancelled") {
    throw conflict("A cancelled event can't be edited", "EVENT_CANCELLED");
  }

  const { rows } = await pool.query(
    `
    INSERT INTO ticket_types (event_id, name, price_paise, capacity, sales_start_at, sales_end_at)
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING ${TICKET_TYPE_COLUMNS}
    `,
    [
      event.id,
      ticketType.name,
      ticketType.price_paise,
      ticketType.capacity,
      ticketType.sales_start_at ?? null,
      ticketType.sales_end_at ?? null,
    ],
  );

  await clearPublicCache(event.id);
  return rows[0];
}

async function updateTicketType(orgId, eventId, ticketTypeId, changes) {
  const event = await findEventOrFail(orgId, eventId);
  if (event.status === "cancelled") {
    throw conflict("A cancelled event can't be edited", "EVENT_CANCELLED");
  }

  const { setSql, values } = buildUpdate(changes, TICKET_TYPE_EDITABLE_COLUMNS);
  let rows;
  try {
    ({ rows } = await pool.query(
      `
      UPDATE ticket_types
      SET ${setSql}
      WHERE id = $${values.length + 1} AND event_id = $${values.length + 2}
      RETURNING ${TICKET_TYPE_COLUMNS}
      `,
      [...values, ticketTypeId, event.id],
    ));
  } catch (err) {
    // The CHECK (reserved <= capacity) stopped it.
    if (err.constraint === "ticket_types_reserved_range") {
      throw conflict("Capacity can't be lower than the tickets already booked", "CAPACITY_TOO_LOW");
    }
    throw err;
  }
  if (!rows[0]) {
    throw notFound("Ticket type not found", "TICKET_TYPE_NOT_FOUND");
  }

  await clearPublicCache(event.id);
  return rows[0];
}

// Only while the event is a draft, because then nothing can have been sold.
async function deleteTicketType(orgId, eventId, ticketTypeId) {
  const event = await findEventOrFail(orgId, eventId);
  if (event.status !== "draft") {
    throw conflict("Ticket types can only be deleted while the event is a draft", "NOT_DRAFT");
  }

  const { rowCount } = await pool.query(
    `DELETE FROM ticket_types WHERE id = $1 AND event_id = $2`,
    [ticketTypeId, event.id],
  );
  if (rowCount === 0) {
    throw notFound("Ticket type not found", "TICKET_TYPE_NOT_FOUND");
  }

  await clearPublicCache(event.id);
}

module.exports = { createTicketType, updateTicketType, deleteTicketType };

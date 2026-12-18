// Runs email jobs. If sending fails, the error makes BullMQ retry the job later.
const { pool } = require("../db");
const { sendMail } = require("../helpers/mailer");
const { ticketsEmail } = require("../emails/ticketsEmail");
const { refundEmail } = require("../emails/refundEmail");

async function processEmailJob(job) {
  if (job.name === "tickets") return sendTicketsEmail(job.data.orderId);
  if (job.name === "refunded") return sendRefundEmail(job.data.orderId);
  throw new Error(`Unknown email job: ${job.name}`);
}

async function sendTicketsEmail(orderId) {
  const order = await loadOrder(orderId);
  // Refunded meanwhile, or a retry after the email already went out.
  if (!order || order.status !== "paid" || order.tickets_emailed_at) return "skipped";

  const { rows: tickets } = await pool.query(
    `SELECT id, seat_number FROM tickets WHERE order_id = $1 AND status = 'valid' ORDER BY seat_number`,
    [orderId],
  );
  const email = await ticketsEmail(order, tickets);
  await sendMail({ to: order.buyer_email, ...email });

  await pool.query(`UPDATE orders SET tickets_emailed_at = now() WHERE id = $1`, [orderId]);
  return "sent";
}

async function sendRefundEmail(orderId) {
  const order = await loadOrder(orderId);
  if (!order || order.status !== "refunded") return "skipped";

  await sendMail({ to: order.buyer_email, ...refundEmail(order) });
  return "sent";
}

async function loadOrder(orderId) {
  const { rows } = await pool.query(
    `
    SELECT o.id, o.event_id, o.quantity, o.amount_paise, o.status, o.tickets_emailed_at,
           e.title AS event_title, e.starts_at AS event_starts_at, e.venue AS event_venue,
           e.status AS event_status, t.name AS ticket_type_name, u.email AS buyer_email
    FROM orders o
    JOIN events e ON e.id = o.event_id
    JOIN ticket_types t ON t.id = o.ticket_type_id
    JOIN users u ON u.id = o.user_id
    WHERE o.id = $1
    `,
    [orderId],
  );
  return rows[0] || null;
}

module.exports = { processEmailJob };

// "Your tickets": one QR code per ticket, attached as images and shown inline.
const QRCode = require("qrcode");
const { signTicketCode } = require("../helpers/ticketCodes");
const { formatRupees } = require("../helpers/money");
const { escapeHtml, formatEventDate, emailLayout } = require("./layout");

async function ticketsEmail(order, tickets) {
  const attachments = [];
  const ticketBlocks = [];

  for (const ticket of tickets) {
    const code = signTicketCode({ ticketId: ticket.id, eventId: order.event_id });
    const cid = `ticket-${ticket.id}@ticketrush`;
    attachments.push({
      filename: `ticket-${ticket.seat_number}.png`,
      content: await QRCode.toBuffer(code, { width: 360, margin: 1 }),
      cid, // the <img src="cid:..."> below shows this attachment inline
    });
    ticketBlocks.push(`
      <td style="padding:8px;text-align:center">
        <img src="cid:${cid}" width="180" height="180" alt="Ticket QR code" style="display:block;margin:0 auto">
        <div style="font-size:12px;color:#8a86a3;margin-top:6px">Ticket ${ticket.seat_number} of ${tickets.length}</div>
      </td>`);
  }

  // Two QR codes per row.
  const rows = [];
  for (let i = 0; i < ticketBlocks.length; i += 2) {
    rows.push(`<tr>${ticketBlocks.slice(i, i + 2).join("")}</tr>`);
  }

  const body = `
    <p style="margin:0 0 4px;font-size:20px;font-weight:bold">${escapeHtml(order.event_title)}</p>
    <p style="margin:0;color:#4b4766">${escapeHtml(formatEventDate(order.event_starts_at))}</p>
    <p style="margin:0 0 20px;color:#4b4766">${escapeHtml(order.event_venue)}</p>
    <p style="margin:0 0 16px">
      ${order.quantity} x ${escapeHtml(order.ticket_type_name)} &middot; ${formatRupees(order.amount_paise)}
    </p>
    <table role="presentation" width="100%">${rows.join("")}</table>
    <p style="margin:20px 0 0;font-size:13px;color:#4b4766">
      Show a QR code at the gate. Each code works once, and screenshots are fine.
    </p>`;

  return {
    subject: `Your tickets for ${order.event_title}`,
    html: emailLayout({ heading: "You're in! 🎟️", body }),
    text: `Your ${order.quantity} ticket(s) for ${order.event_title} are confirmed. Open TicketRush to see the QR codes.`,
    attachments,
  };
}

module.exports = { ticketsEmail };

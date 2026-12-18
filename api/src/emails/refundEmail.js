// "Your money is on its way back."
const { formatRupees } = require("../helpers/money");
const { escapeHtml, emailLayout } = require("./layout");

function refundEmail(order) {
  const reason = order.event_status === "cancelled"
    ? "The organizer cancelled this event."
    : "This order was refunded.";

  const body = `
    <p style="margin:0 0 4px;font-size:20px;font-weight:bold">${escapeHtml(order.event_title)}</p>
    <p style="margin:0 0 16px;color:#4b4766">${reason}</p>
    <p style="margin:0">
      We've refunded <b>${formatRupees(order.amount_paise)}</b> for ${order.quantity} x ${escapeHtml(order.ticket_type_name)}.
      It usually reaches your account in 5 to 7 working days.
    </p>`;

  return {
    subject: `Refund for ${order.event_title}`,
    html: emailLayout({ heading: "Refund on its way", body }),
    text: `${reason} We've refunded ${formatRupees(order.amount_paise)}. It usually takes 5 to 7 working days.`,
  };
}

module.exports = { refundEmail };

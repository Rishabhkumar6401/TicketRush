// Shared look for every email. Plain tables and inline styles: email apps ignore most CSS.
const config = require("../config");

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

// Events are in India, so dates are shown in India time.
function formatEventDate(date) {
  return new Date(date).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "full",
    timeStyle: "short",
  });
}

function emailLayout({ heading, body }) {
  return `<!doctype html>
<html>
<body style="margin:0;padding:24px;background:#f4f2fb;font-family:Arial,Helvetica,sans-serif;color:#1d1b2e">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto">
    <tr><td style="background:#16122b;border-radius:16px 16px 0 0;padding:24px 28px">
      <div style="color:#ff6b4a;font-weight:bold;letter-spacing:2px;font-size:12px">TICKETRUSH</div>
      <div style="color:#ffffff;font-size:22px;font-weight:bold;margin-top:8px">${heading}</div>
    </td></tr>
    <tr><td style="background:#ffffff;border-radius:0 0 16px 16px;padding:28px">
      ${body}
      <p style="margin:28px 0 0;font-size:12px;color:#8a86a3">
        Sent by TicketRush. <a href="${config.appUrl}/tickets" style="color:#6d4aff">See your tickets</a>
      </p>
    </td></tr>
  </table>
</body>
</html>`;
}

module.exports = { escapeHtml, formatEventDate, emailLayout };

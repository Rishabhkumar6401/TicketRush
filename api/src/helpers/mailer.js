// Sends email over SMTP. Locally that's Mailpit (open http://localhost:8026 to see the emails).
const nodemailer = require("nodemailer");
const config = require("../config");

const transport = nodemailer.createTransport(config.smtpUrl);

async function sendMail({ to, subject, html, text, attachments }) {
  await transport.sendMail({ from: config.mailFrom, to, subject, html, text, attachments });
}

module.exports = { sendMail };

// Structured JSON logs (pino). Pretty, coloured output in development.
const pino = require("pino");

const isProd = process.env.NODE_ENV === "production";

const logger = pino({
  level: process.env.LOG_LEVEL || "info",
  // Never print secrets, even by accident.
  redact: ["req.headers.authorization", "req.headers.cookie", "*.password", "*.password_hash"],
  ...(isProd ? {} : { transport: { target: "pino-pretty", options: { translateTime: "HH:MM:ss" } } }),
});

module.exports = { logger };

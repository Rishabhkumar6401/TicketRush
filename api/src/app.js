// Builds the Express app. server.js starts it. Kept apart so tests can use the app without a server.
const crypto = require("crypto");
const express = require("express");
const pinoHttp = require("pino-http");
const cookieParser = require("cookie-parser");
const config = require("./config");
const { logger } = require("./logger");
const { notFound } = require("./helpers/errors");
const { errorHandler } = require("./middlewares/errorHandler");
const routes = require("./routes");

function createApp() {
  const app = express();
  app.disable("x-powered-by"); // don't tell attackers we run Express
  app.set("trust proxy", config.trustProxy);

  app.use(pinoHttp({
    logger,
    // Reuse the caller's X-Request-Id or make one, and send it back.
    // One id then links a user's bug report to our logs.
    genReqId: (req, res) => {
      const id = req.headers["x-request-id"] || crypto.randomUUID();
      res.setHeader("X-Request-Id", id);
      return id;
    },
    autoLogging: { ignore: (req) => req.url === "/health" },
    serializers: {
      req: (req) => ({ id: req.id, method: req.method, url: req.url }),
      res: (res) => ({ status: res.statusCode }),
    },
  }));

  // Keep the raw bytes too: webhook signatures are checked over the exact body we received.
  app.use(express.json({
    limit: "100kb",
    verify: (req, res, buffer) => {
      req.rawBody = buffer;
    },
  }));
  app.use(cookieParser());

  app.use(routes);

  app.use((req, res, next) => next(notFound("Route not found", "ROUTE_NOT_FOUND")));
  app.use(errorHandler); // every error ends up here

  return app;
}

module.exports = { createApp };

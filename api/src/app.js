// Builds the Express app. Kept separate from server.js so tests can import the app
// without starting a real server.
const express = require("express");
const healthRouter = require("./routes/health");

function createApp() {
  const app = express();

  app.use(express.json({ limit: "100kb" }));

  app.use(healthRouter);

  // Unknown route
  app.use((req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  // Error handler: Express 5 sends errors from async handlers here automatically.
  // (4 arguments is how Express knows this is an error handler.)
  app.use((err, req, res, next) => {
    console.error("[api] unhandled error:", err);
    res.status(500).json({ error: "Something went wrong" });
  });

  return app;
}

module.exports = { createApp };

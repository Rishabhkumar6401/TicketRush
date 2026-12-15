// PostgreSQL connection pool.
// A pool keeps a few connections open and lends them out per query,
// so we don't pay the cost of opening a new connection on every request.
const { Pool } = require("pg");
const config = require("./config");

const pool = new Pool({
  connectionString: config.databaseUrl,
  max: 10,                        // at most 10 open connections (Claude's pick)
  idleTimeoutMillis: 30_000,      // close a connection idle for 30 s
  connectionTimeoutMillis: 5_000, // give up if no connection is free within 5 s
});

// Errors on idle connections (e.g. the database restarted) would crash the app if unhandled.
pool.on("error", (err) => {
  console.error("[db] idle connection error:", err.message);
});

module.exports = { pool };

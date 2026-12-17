// PostgreSQL connection pool.
// A pool keeps a few connections open and lends them out per query,
// so we don't pay the cost of opening a new connection on every request.
const { Pool } = require("pg");
const config = require("./config");
const { logger } = require("./logger");

const pool = new Pool({
  connectionString: config.databaseUrl,
  max: 10,                        // at most 10 open connections
  idleTimeoutMillis: 30_000,      // close a connection idle for 30 s
  connectionTimeoutMillis: 5_000, // give up if no connection is free within 5 s
});

// Errors on idle connections (e.g. the database restarted) would crash the app if unhandled.
pool.on("error", (err) => {
  logger.error({ err: err.message }, "db error");
});

// Run several queries as ONE unit: all succeed, or none do.
// Usage: await withTransaction(async (client) => { await client.query(...); ... });
// All queries inside must use `client` (the same connection), not `pool`.
async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release(); // always give the connection back to the pool
  }
}

module.exports = { pool, withTransaction };

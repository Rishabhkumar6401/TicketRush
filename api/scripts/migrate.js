// Applies every new file in api/migrations/ in name order, once.
//   npm run migrate
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { pool } = require("../src/db");

const DIR = path.join(__dirname, "..", "migrations");
const LOCK_ID = 727001; // any fixed number; same number = same lock

async function main() {
  const client = await pool.connect();
  try {
    // Only one migrator at a time, even if 3 servers start together.
    await client.query("SELECT pg_advisory_lock($1)", [LOCK_ID]);

    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name       text PRIMARY KEY,
        checksum   text NOT NULL,
        applied_at timestamptz NOT NULL DEFAULT now()
      )`);

    const { rows } = await client.query("SELECT name, checksum FROM schema_migrations");
    const applied = new Map(rows.map((r) => [r.name, r.checksum]));

    const files = fs.readdirSync(DIR).filter((f) => f.endsWith(".sql")).sort();
    let ran = 0;

    for (const file of files) {
      const sql = fs.readFileSync(path.join(DIR, file), "utf8");
      const checksum = crypto.createHash("sha256").update(sql).digest("hex");

      if (applied.has(file)) {
        // Editing an old migration is a bug: other databases already ran the old version.
        if (applied.get(file) !== checksum) {
          throw new Error(`${file} was changed after it was applied. Add a new migration instead.`);
        }
        continue;
      }

      // Postgres can roll back CREATE/ALTER TABLE, so a half-applied migration is impossible.
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations (name, checksum) VALUES ($1, $2)", [file, checksum]);
        await client.query("COMMIT");
        console.log(`applied ${file}`);
        ran++;
      } catch (err) {
        await client.query("ROLLBACK");
        throw new Error(`${file} failed, nothing from it was applied: ${err.message}`);
      }
    }

    console.log(ran ? `done, ${ran} migration(s) applied` : "already up to date");
  } finally {
    await client.query("SELECT pg_advisory_unlock($1)", [LOCK_ID]).catch(() => {});
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("migration failed:", err.message);
  process.exit(1);
});

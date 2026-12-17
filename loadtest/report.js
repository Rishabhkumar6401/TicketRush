// After a run: did we sell more tickets than seats?
//   node --env-file=../.env report.js
const { pool } = require("../api/src/db");
const data = require("./data.json");

async function report() {
  const { rows: [result] } = await pool.query(
    `
    SELECT t.capacity,
           t.reserved,
           coalesce(sum(o.quantity), 0)::int AS sold
    FROM ticket_types t
    LEFT JOIN orders o ON o.ticket_type_id = t.id AND o.status IN ('held', 'paid')
    WHERE t.id = $1
    GROUP BY t.id
    `,
    [data.ticketTypeId],
  );

  const oversold = Math.max(result.sold - result.capacity, 0);
  console.log(`DB ${JSON.stringify({ ...result, oversold, counter_wrong_by: result.sold - result.reserved })}`);
}

report().finally(() => pool.end());

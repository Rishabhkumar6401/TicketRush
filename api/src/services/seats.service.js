// Reserving seats: the heart of the booking flow.
//
// Four versions of the same job, so we can load-test and compare them.
// Pick one with BOOKING_STRATEGY in .env. Only "naive" is wrong (on purpose).
//
// Every version gets `saveOrder(db)`, which checks the buyer's limit and inserts the order.
// It must use the `db` it is given, so the order is saved in the same transaction.
// It can throw (e.g. buyer limit reached); then no seats may stay reserved.
const config = require("../config");
const { pool, withTransaction } = require("../db");
const { acquireLock, releaseLock } = require("../helpers/redisLock");
const { conflict } = require("../helpers/errors");

function soldOut() {
  return conflict("Not enough tickets left", "SOLD_OUT");
}

// 1. NAIVE (BROKEN): read the count, check it in JavaScript, write the new count.
// Two requests can both read "99 taken", both think 1 seat is left, and both book it.
// The second write also overwrites the first ("lost update"), so the count is wrong too.
async function reserveNaive(ticketTypeId, quantity, saveOrder) {
  const { rows } = await pool.query(
    `SELECT capacity, reserved FROM ticket_types WHERE id = $1`,
    [ticketTypeId],
  );
  const { capacity, reserved } = rows[0];
  if (reserved + quantity > capacity) throw soldOut();

  // No transaction here, so save the order first: if it's rejected, nothing is reserved yet.
  const order = await saveOrder(pool);
  await pool.query(
    `UPDATE ticket_types SET reserved = $2 WHERE id = $1`,
    [ticketTypeId, reserved + quantity],
  );
  return order;
}

// 2. ROW LOCK: same steps, but SELECT ... FOR UPDATE locks the ticket type row.
// Everyone else who wants this row waits until we COMMIT. Correct, but buyers queue up.
async function reserveWithRowLock(ticketTypeId, quantity, saveOrder) {
  return withTransaction(async (db) => {
    const { rows } = await db.query(
      `SELECT capacity, reserved FROM ticket_types WHERE id = $1 FOR UPDATE`,
      [ticketTypeId],
    );
    const { capacity, reserved } = rows[0];
    if (reserved + quantity > capacity) throw soldOut();

    await db.query(
      `UPDATE ticket_types SET reserved = reserved + $2 WHERE id = $1`,
      [ticketTypeId, quantity],
    );
    return saveOrder(db);
  });
}

// 3. ATOMIC UPDATE: check and change in ONE statement. Postgres does both together,
// so there is no gap between "read" and "write" for another request to sneak into.
// If no row was updated, there weren't enough seats.
async function reserveAtomic(ticketTypeId, quantity, saveOrder) {
  return withTransaction(async (db) => {
    const { rowCount } = await db.query(
      `
      UPDATE ticket_types
      SET reserved = reserved + $2
      WHERE id = $1
        AND reserved + $2 <= capacity
      `,
      [ticketTypeId, quantity],
    );
    if (rowCount === 0) throw soldOut();

    return saveOrder(db);
  });
}

// 4. REDIS LOCK: only one request per ticket type runs the (naive) code at a time.
// Works across many servers, but everyone waits for one lock, and if the work takes
// longer than the lock's TTL, the lock expires and two requests can get in again.
async function reserveWithRedisLock(ticketTypeId, quantity, saveOrder) {
  const lock = await acquireLock(`lock:ticket-type:${ticketTypeId}`);
  try {
    return await reserveNaive(ticketTypeId, quantity, saveOrder);
  } finally {
    await releaseLock(lock);
  }
}

const strategies = {
  naive: reserveNaive,
  row_lock: reserveWithRowLock,
  atomic: reserveAtomic,
  redis_lock: reserveWithRedisLock,
};

async function reserveSeats(ticketTypeId, quantity, saveOrder) {
  const reserve = strategies[config.bookingStrategy];
  return reserve(ticketTypeId, quantity, saveOrder);
}

// Gives seats back (cancelled or expired order).
async function releaseSeats(ticketTypeId, quantity, db = pool) {
  await db.query(
    `UPDATE ticket_types SET reserved = reserved - $2 WHERE id = $1`,
    [ticketTypeId, quantity],
  );
}

module.exports = { reserveSeats, releaseSeats };

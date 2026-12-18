// The worker process: runs the background jobs (emails, refunds).
// It runs next to the API:  npm run worker
// Several workers can run at once; each job goes to only one of them.
const { Worker } = require("bullmq");
const IORedis = require("ioredis");
const config = require("./config");
const { pool } = require("./db");
const { logger } = require("./logger");
const { closeQueues } = require("./queues");
const { processEmailJob } = require("./workers/emails");
const { processRefundJob } = require("./workers/refunds");
const { startRequeueJob } = require("./jobs/requeueStuckWork");

// Workers wait on Redis for new jobs, so this connection must keep retrying forever.
const connection = new IORedis(config.redisUrl, { maxRetriesPerRequest: null });
connection.on("error", (err) => logger.error({ err: err.message }, "worker redis error"));

const workers = [
  new Worker("emails", processEmailJob, { connection, concurrency: 5 }),
  new Worker("refunds", processRefundJob, { connection, concurrency: 2 }),
];

for (const worker of workers) {
  worker.on("completed", (job, result) => {
    logger.info({ queue: worker.name, job: job.id, result }, "job done");
  });
  worker.on("failed", (job, err) => {
    const lastTry = job && job.attemptsMade >= job.opts.attempts;
    const details = { queue: worker.name, job: job?.id, attempt: job?.attemptsMade, err: err.message };
    if (lastTry) {
      logger.error(details, "job failed on its last try, kept in the failed list");
    } else {
      logger.warn(details, "job failed, will retry");
    }
  });
}

const stopRequeueJob = startRequeueJob();
logger.info("worker started (queues: emails, refunds)");

// Graceful shutdown: let running jobs finish (up to 10 s), then close connections.
let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info(`${signal} received, worker shutting down...`);
  setTimeout(() => process.exit(1), 10_000).unref();

  stopRequeueJob();
  await Promise.all(workers.map((worker) => worker.close()));
  await closeQueues();
  await connection.quit();
  await pool.end();
  logger.info("worker closed cleanly");
  process.exit(0);
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

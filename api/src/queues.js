// Background work (BullMQ, stored in Redis). The API only ADDS jobs here;
// src/worker.js is a separate process that runs them, so slow emails and
// Razorpay calls never slow down a request.
const { Queue } = require("bullmq");
const IORedis = require("ioredis");
const config = require("./config");
const { logger } = require("./logger");

// enableOfflineQueue: false -> if Redis is down, adding a job fails at once instead of
// hanging the request. Nothing is lost: the repair job (jobs/requeueStuckWork.js) finds it later.
const connection = new IORedis(config.redisUrl, { enableOfflineQueue: false, maxRetriesPerRequest: 1 });
connection.on("error", (err) => logger.error({ err: err.message }, "queue redis error"));

const emailQueue = new Queue("emails", { connection });
const refundQueue = new Queue("refunds", { connection });

// Every job retries with growing waits: 10 s, 20 s, 40 s, ...
// A job that fails every attempt stays in the "failed" list (our dead-letter queue) to inspect.
const EMAIL_JOB = {
  attempts: 5,
  backoff: { type: "exponential", delay: 10_000 },
  removeOnComplete: { age: 24 * 60 * 60 },
  removeOnFail: { count: 1000 },
};
const REFUND_JOB = {
  attempts: 8,
  backoff: { type: "exponential", delay: 30_000 }, // up to about an hour in total
  removeOnComplete: { age: 24 * 60 * 60 },
  removeOnFail: { count: 1000 },
};

// The jobId makes a second add of the same job a no-op while the first one still exists.
async function queueTicketEmail(orderId) {
  await addJob(emailQueue, "tickets", { orderId }, { ...EMAIL_JOB, jobId: `tickets-${orderId}` });
}

async function queueRefundEmail(orderId) {
  await addJob(emailQueue, "refunded", { orderId }, { ...EMAIL_JOB, jobId: `refunded-${orderId}` });
}

async function queueRefund(orderId) {
  await addJob(refundQueue, "refund", { orderId }, { ...REFUND_JOB, jobId: `refund-${orderId}` });
}

// Adding a job must never fail the request that already saved its data.
async function addJob(queue, name, data, options) {
  try {
    await queue.add(name, data, options);
  } catch (err) {
    logger.error({ err: err.message, queue: queue.name, name, data }, "could not add job, the repair job will retry");
  }
}

async function closeQueues() {
  await Promise.all([emailQueue.close(), refundQueue.close()]);
  await connection.quit();
}

module.exports = { queueTicketEmail, queueRefundEmail, queueRefund, closeQueues };

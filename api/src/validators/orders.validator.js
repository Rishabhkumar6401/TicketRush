const { z } = require("zod");

const MAX_TICKETS_PER_ORDER = 10;

const createOrderSchema = z.object({
  ticket_type_id: z.uuid(),
  quantity: z.number().int().min(1).max(MAX_TICKETS_PER_ORDER),
});

const orderParams = z.object({
  orderId: z.uuid(),
});

module.exports = { createOrderSchema, orderParams };

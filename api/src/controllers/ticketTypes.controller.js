const ticketTypeService = require("../services/ticketTypes.service");
const { validateInput } = require("../helpers/validateInput");
const {
  createTicketTypeSchema,
  updateTicketTypeSchema,
  eventParams,
  ticketTypeParams,
} = require("../validators/events.validator");

async function create(req, res) {
  const { orgId, eventId } = validateInput(eventParams, req.params);
  const data = validateInput(createTicketTypeSchema, req.body);
  const ticketType = await ticketTypeService.createTicketType(orgId, eventId, data);
  res.status(201).json({ ticket_type: ticketType });
}

async function update(req, res) {
  const { orgId, eventId, ticketTypeId } = validateInput(ticketTypeParams, req.params);
  const changes = validateInput(updateTicketTypeSchema, req.body);
  const ticketType = await ticketTypeService.updateTicketType(orgId, eventId, ticketTypeId, changes);
  res.json({ ticket_type: ticketType });
}

async function remove(req, res) {
  const { orgId, eventId, ticketTypeId } = validateInput(ticketTypeParams, req.params);
  await ticketTypeService.deleteTicketType(orgId, eventId, ticketTypeId);
  res.status(204).end();
}

module.exports = { create, update, remove };

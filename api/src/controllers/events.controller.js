const eventService = require("../services/events.service");
const { validateInput } = require("../helpers/validateInput");
const {
  createEventSchema,
  updateEventSchema,
  changeStatusSchema,
  eventParams,
} = require("../validators/events.validator");

async function create(req, res) {
  const data = validateInput(createEventSchema, req.body);
  const event = await eventService.createEvent(req.params.orgId, data);
  res.status(201).json({ event });
}

async function list(req, res) {
  const events = await eventService.listEvents(req.params.orgId);
  res.json({ events });
}

async function show(req, res) {
  const { orgId, eventId } = validateInput(eventParams, req.params);
  const event = await eventService.getEvent(orgId, eventId);
  res.json({ event });
}

async function stats(req, res) {
  const { orgId, eventId } = validateInput(eventParams, req.params);
  const result = await eventService.getEventStats(orgId, eventId);
  res.json(result);
}

async function update(req, res) {
  const { orgId, eventId } = validateInput(eventParams, req.params);
  const changes = validateInput(updateEventSchema, req.body);
  const event = await eventService.updateEvent(orgId, eventId, changes);
  res.json({ event });
}

async function changeStatus(req, res) {
  const { orgId, eventId } = validateInput(eventParams, req.params);
  const { status } = validateInput(changeStatusSchema, req.body);
  const event = await eventService.changeStatus(orgId, eventId, status);
  res.json({ event });
}

module.exports = { create, list, show, stats, update, changeStatus };

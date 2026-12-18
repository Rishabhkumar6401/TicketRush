const publicService = require("../services/public.service");
const { validateInput } = require("../helpers/validateInput");
const { publicOrgParams, publicEventParams } = require("../validators/events.validator");

// X-Cache shows whether the answer came from Redis (HIT) or Postgres (MISS).

async function listEvents(req, res) {
  const { orgSlug } = validateInput(publicOrgParams, req.params);
  const { organization, events, cacheHit } = await publicService.listPublicEvents(orgSlug);
  res.set("X-Cache", cacheHit ? "HIT" : "MISS").json({ organization, events });
}

async function showEvent(req, res) {
  const { orgSlug, eventSlug } = validateInput(publicEventParams, req.params);
  const { event, cacheHit } = await publicService.getPublicEvent(orgSlug, eventSlug);
  res.set("X-Cache", cacheHit ? "HIT" : "MISS").json({ event });
}

module.exports = { listEvents, showEvent };

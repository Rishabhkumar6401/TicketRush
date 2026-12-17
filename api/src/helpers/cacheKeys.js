// Cache key names live here, so the code that saves and the code that clears always agree.
const PUBLIC_CACHE_TTL = 60; // seconds

function publicEventKey(orgSlug, eventSlug) {
  return `public:event:${orgSlug}:${eventSlug}`.toLowerCase();
}

function publicEventListKey(orgSlug) {
  return `public:org-events:${orgSlug}`.toLowerCase();
}

module.exports = { PUBLIC_CACHE_TTL, publicEventKey, publicEventListKey };

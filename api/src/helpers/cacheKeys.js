// Cache key names live here, so the code that saves and the code that clears always agree.
const PUBLIC_CACHE_TTL = 60; // seconds
const SEATS_LEFT_CACHE_TTL = 2; // seats change every second in a rush, so this cache is tiny

function publicEventKey(orgSlug, eventSlug) {
  return `public:event:${orgSlug}:${eventSlug}`.toLowerCase();
}

function publicEventListKey(orgSlug) {
  return `public:org-page:${orgSlug}`.toLowerCase();
}

function seatsLeftKey(eventId) {
  return `public:seats-left:${eventId}`;
}

module.exports = { PUBLIC_CACHE_TTL, SEATS_LEFT_CACHE_TTL, publicEventKey, publicEventListKey, seatsLeftKey };

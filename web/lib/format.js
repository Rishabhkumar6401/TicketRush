// Display helpers. Money is integer paise; events are shown in India time.
const TIME_ZONE = "Asia/Kolkata";

export function formatRupees(paise, { free = "Free" } = {}) {
  if (paise === 0) return free;
  return `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

// "₹2.4L" style for big dashboard numbers.
export function formatRupeesShort(paise) {
  const rupees = paise / 100;
  if (rupees >= 1_00_00_000) return `₹${(rupees / 1_00_00_000).toFixed(1)}Cr`;
  if (rupees >= 1_00_000) return `₹${(rupees / 1_00_000).toFixed(1)}L`;
  if (rupees >= 1_000) return `₹${(rupees / 1_000).toFixed(1)}K`;
  return `₹${Math.round(rupees)}`;
}

export function formatDateTime(iso) {
  return new Date(iso).toLocaleString("en-IN", {
    timeZone: TIME_ZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatDate(iso) {
  return new Date(iso).toLocaleDateString("en-IN", {
    timeZone: TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatTime(iso) {
  return new Date(iso).toLocaleTimeString("en-IN", { timeZone: TIME_ZONE, hour: "numeric", minute: "2-digit" });
}

// { month: "JAN", day: "17" } for the little calendar badge.
export function dateBadge(iso) {
  const date = new Date(iso);
  return {
    month: date.toLocaleString("en-IN", { timeZone: TIME_ZONE, month: "short" }).toUpperCase(),
    day: date.toLocaleString("en-IN", { timeZone: TIME_ZONE, day: "numeric" }),
  };
}

// "in 3 days", "in 5 hours"
export function timeFromNow(iso) {
  const ms = new Date(iso).getTime() - Date.now();
  const minutes = Math.round(ms / 60_000);
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (Math.abs(minutes) < 60) return rtf.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 48) return rtf.format(hours, "hour");
  return rtf.format(Math.round(hours / 24), "day");
}

// For <input type="datetime-local">: "2027-01-17T10:00" in India time.
export function toLocalInputValue(iso) {
  if (!iso) return "";
  const date = new Date(new Date(iso).getTime() + 5.5 * 60 * 60 * 1000);
  return date.toISOString().slice(0, 16);
}

// And back: "2027-01-17T10:00" (India time) -> ISO with offset, as the API wants.
export function fromLocalInputValue(value) {
  return value ? `${value}:00+05:30` : null;
}

// "Spring Fest 2027!" -> "spring-fest-2027"
export function slugify(text) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

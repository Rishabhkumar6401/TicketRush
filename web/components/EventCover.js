// The event's poster image, or, when it has none, a generated gig poster:
// a flat colour block, halftone dots and the title in tall capitals.
// The slug picks the colours, so an event always gets the same poster.
import { cx } from "@/lib/cx";

const POSTERS = [
  { background: "#ff4f1f", ink: "#111111" },
  { background: "#2747ff", ink: "#ffffff" },
  { background: "#d6f04a", ink: "#111111" },
  { background: "#111111", ink: "#ff4f1f" },
  { background: "#ffb3c7", ink: "#111111" },
];

function hash(text) {
  let value = 0;
  for (const char of text) value = (value * 31 + char.charCodeAt(0)) >>> 0;
  return value;
}

export function EventCover({ event, className, children, titleSize = "text-5xl" }) {
  if (event.cover_image_url) {
    return (
      <div className={cx("relative overflow-hidden bg-ink", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={event.cover_image_url} alt="" className="absolute inset-0 size-full object-cover" loading="lazy" />
        {children}
      </div>
    );
  }

  const poster = POSTERS[hash(event.slug || event.title || "event") % POSTERS.length];
  return (
    <div className={cx("relative overflow-hidden", className)} style={{ background: poster.background, color: poster.ink }}>
      <div className="halftone absolute -right-10 -top-10 size-2/3 rounded-full opacity-25" />
      <div className={cx("poster absolute inset-x-5 bottom-4 line-clamp-3", titleSize)}>{event.title}</div>
      {children}
    </div>
  );
}

import { formatTime } from "@/lib/format";

// "SAT 17 JAN 2027 / 10:00 AM" in small mono capitals.
export function EventDateLine({ iso, className = "text-signal-dark" }) {
  const date = new Date(iso).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return (
    <div className={`label ${className}`}>
      {date.replaceAll(",", "")} <span className="text-faint">at</span> {formatTime(iso)}
    </div>
  );
}

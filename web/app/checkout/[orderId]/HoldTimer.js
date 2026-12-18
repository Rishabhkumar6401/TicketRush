// The 10-minute hold as a ring that empties, with the time left in the middle.
import { cx } from "@/lib/cx";

const HOLD_MS = 10 * 60 * 1000;
const RING = 2 * Math.PI * 54;

export function HoldTimer({ msLeft }) {
  const seconds = Math.max(0, Math.floor(msLeft / 1000));
  const urgent = seconds < 120;
  const shown = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  return (
    <div className="flex items-center gap-5">
      <div className="relative size-28 shrink-0">
        <svg viewBox="0 0 120 120" className="size-full -rotate-90">
          <circle cx="60" cy="60" r="54" fill="none" stroke="#e4e1da" strokeWidth="9" />
          <circle
            cx="60" cy="60" r="54" fill="none" strokeWidth="9" strokeLinecap="round"
            stroke={urgent ? "#d93025" : "#ff4f1f"}
            strokeDasharray={RING}
            strokeDashoffset={RING * (1 - Math.min(1, msLeft / HOLD_MS))}
            className="transition-[stroke-dashoffset] duration-1000 ease-linear"
          />
        </svg>
        <span className={cx("poster absolute inset-0 grid place-items-center text-4xl tabular-nums", urgent && "text-stop")}>{shown}</span>
      </div>
      <div>
        <div className="font-semibold">Your seats are held</div>
        <p className="mt-1 text-sm text-muted">Pay before the timer ends. After that, the seats go back on sale for everyone.</p>
      </div>
    </div>
  );
}

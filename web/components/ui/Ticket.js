// A paper ticket: main part and a stub, split by a perforated line with two punched notches.
// notchColor must match the background the ticket sits on.
import { cx } from "@/lib/cx";

export function Ticket({ children, stub, className, notchColor = "var(--color-paper)", vertical }) {
  return (
    <div className={cx("relative flex overflow-hidden rounded-lg border border-ink bg-card", vertical ? "flex-col" : "flex-row", className)}>
      <div className="min-w-0 flex-1">{children}</div>
      {stub && (
        <div className={cx("relative shrink-0", vertical ? "border-t border-dashed border-ink/40" : "border-l border-dashed border-ink/40")}>
          <span
            className={cx("absolute size-5 rounded-full border border-ink", vertical ? "-left-2.5 -top-2.5" : "-left-2.5 -top-2.5")}
            style={{ background: notchColor }}
          />
          <span
            className={cx("absolute size-5 rounded-full border border-ink", vertical ? "-right-2.5 -top-2.5" : "-bottom-2.5 -left-2.5")}
            style={{ background: notchColor }}
          />
          {stub}
        </div>
      )}
    </div>
  );
}

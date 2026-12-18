"use client";
import { CountUp } from "../ui/CountUp";
import { cx } from "@/lib/cx";

// A big dashboard number, counting up when it appears.
export function StatCard({ label, value, format, hint, accent, className }) {
  return (
    <div className={cx("rounded-lg border border-ink bg-card p-5", accent && "bg-ink text-white", className)}>
      <div className={cx("label", accent ? "text-white/50" : "text-muted")}>{label}</div>
      <div className={cx("poster mt-3 text-5xl", accent && "text-signal")}>
        <CountUp value={value} format={format} />
      </div>
      {hint && <div className={cx("mt-2 text-xs", accent ? "text-white/60" : "text-muted")}>{hint}</div>}
    </div>
  );
}

"use client";
// Tickets sold per day for the last 14 days, as bars. Hover a bar for the numbers.
import { useState } from "react";
import { motion } from "motion/react";
import { formatRupees } from "@/lib/format";
import { cx } from "@/lib/cx";

const DAYS = 14;

// The API only returns days with sales; fill the gaps with zeros.
function lastDays(salesByDay) {
  const byDay = Object.fromEntries(salesByDay.map((row) => [row.day, row]));
  const days = [];
  for (let i = DAYS - 1; i >= 0; i--) {
    const date = new Date(Date.now() + 5.5 * 3600 * 1000 - i * 86400 * 1000); // India date
    const key = date.toISOString().slice(0, 10);
    days.push({ day: key, tickets: byDay[key]?.tickets || 0, revenue_paise: byDay[key]?.revenue_paise || 0 });
  }
  return days;
}

export function SalesChart({ salesByDay }) {
  const days = lastDays(salesByDay);
  const max = Math.max(1, ...days.map((day) => day.tickets));
  const [hovered, setHovered] = useState(days.length - 1);
  const shown = days[hovered];
  const total = days.reduce((sum, day) => sum + day.tickets, 0);

  return (
    <div className="rounded-lg border border-ink bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="label text-muted">Tickets sold, last {DAYS} days</div>
          <div className="poster mt-2 text-5xl">{total.toLocaleString("en-IN")}</div>
        </div>
        <div className="rounded-md bg-paper px-3 py-2 text-right">
          <div className="label text-muted">{new Date(shown.day).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</div>
          <div className="font-mono text-sm font-semibold">{shown.tickets} sold, {formatRupees(shown.revenue_paise, { free: "₹0" })}</div>
        </div>
      </div>

      <div className="mt-6 flex h-44 items-end gap-1.5" onMouseLeave={() => setHovered(days.length - 1)}>
        {days.map((day, i) => (
          <div key={day.day} className="flex h-full flex-1 flex-col justify-end" onMouseEnter={() => setHovered(i)}>
            <motion.div
              className={cx("w-full rounded-t-[3px]", i === hovered ? "bg-signal" : "bg-ink")}
              initial={{ height: 0 }}
              animate={{ height: `${Math.max(day.tickets > 0 ? 3 : 1, (day.tickets / max) * 100)}%` }}
              transition={{ duration: 0.7, delay: i * 0.03, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
        ))}
      </div>
      <div className="label mt-2 flex justify-between text-faint">
        <span>{new Date(days[0].day).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
        <span>Today</span>
      </div>
    </div>
  );
}

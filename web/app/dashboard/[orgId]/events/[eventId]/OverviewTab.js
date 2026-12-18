"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useOrg } from "@/lib/useOrg";
import { formatRupees, formatRupeesShort } from "@/lib/format";
import { StatCard } from "@/components/dashboard/StatCard";
import { SalesChart } from "@/components/dashboard/SalesChart";
import { SeatMeter } from "@/components/SeatMeter";

export function OverviewTab({ event }) {
  const { orgId } = useOrg();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api(`/orgs/${orgId}/events/${event.id}/stats`).then(setStats).catch(() => setStats({ ticket_types: [], sales_by_day: [] }));
  }, [orgId, event.id]);

  if (!stats) return <div className="h-96 skeleton" />;

  const types = stats.ticket_types;
  const sum = (key) => types.reduce((total, type) => total + type[key], 0);
  const capacity = sum("capacity");

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Revenue" value={sum("revenue_paise")} format={formatRupeesShort} accent />
        <StatCard label="Tickets sold" value={sum("sold")} hint={`of ${capacity.toLocaleString("en-IN")} seats`} />
        <StatCard label="Held right now" value={sum("held")} hint="Waiting for payment, up to 10 min" />
        <StatCard label="Seats left" value={capacity - sum("reserved")} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
        <SalesChart salesByDay={stats.sales_by_day} />

        <div className="rounded-lg border border-ink bg-card p-5">
          <div className="label text-muted">By ticket type</div>
          <ul className="mt-4 space-y-5">
            {types.map((type) => (
              <li key={type.id}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-semibold">{type.name}</span>
                  <span className="font-mono text-sm">{formatRupees(type.revenue_paise, { free: "₹0" })}</span>
                </div>
                <SeatMeter taken={type.reserved} capacity={type.capacity} className="mt-2" />
                <div className="mt-1.5 flex gap-4 font-mono text-[11px] text-muted">
                  <span>{type.sold} sold</span>
                  {type.held > 0 && <span className="text-warn">{type.held} held</span>}
                  <span>{type.capacity - type.reserved} left</span>
                </div>
              </li>
            ))}
            {types.length === 0 && <li className="text-sm text-muted">No ticket types yet.</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}

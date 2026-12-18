"use client";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { formatRupees } from "@/lib/format";
import { EventCover } from "../EventCover";
import { EventDateLine } from "../EventDateLine";
import { SeatMeter } from "../SeatMeter";
import { StatusBadge } from "../ui/Badge";

// One event in the dashboard list: poster, status, seats sold and revenue.
export function EventRow({ event, orgId }) {
  return (
    <Link
      href={`/dashboard/${orgId}/events/${event.id}`}
      className="group grid items-center gap-5 rounded-lg border border-ink bg-card p-3 transition hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_#111] sm:grid-cols-[7rem_1fr_12rem_7rem]"
    >
      <EventCover event={event} className="hidden aspect-[4/3] rounded-md sm:block" titleSize="text-xl" />
      <div className="min-w-0 px-2 sm:px-0">
        <div className="flex items-center gap-2"><StatusBadge status={event.status} /></div>
        <div className="poster mt-2 truncate text-3xl">{event.title}</div>
        <EventDateLine iso={event.starts_at} className="mt-1 text-muted" />
      </div>
      <div className="px-2 sm:px-0">
        <div className="flex justify-between text-xs"><span className="label text-muted">Sold</span><span className="font-mono font-semibold">{event.sold} / {event.capacity}</span></div>
        <SeatMeter taken={event.sold} capacity={event.capacity} blocks={16} className="mt-2" />
      </div>
      <div className="flex items-center justify-between px-2 sm:block sm:px-0 sm:text-right">
        <div className="label text-muted">Revenue</div>
        <div className="poster mt-1 text-3xl">{formatRupees(event.revenue_paise, { free: "₹0" })}</div>
        <ArrowUpRight className="hidden size-4 text-muted transition group-hover:text-signal sm:ml-auto sm:mt-1 sm:block" />
      </div>
    </Link>
  );
}

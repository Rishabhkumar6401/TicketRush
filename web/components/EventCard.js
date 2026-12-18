"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { formatRupees } from "@/lib/format";
import { EventCover } from "./EventCover";
import { EventDateLine } from "./EventDateLine";

export function EventCard({ event, orgSlug, index = 0 }) {
  const price = event.from_price_paise === null ? null : event.from_price_paise === 0 ? "Free entry" : `From ${formatRupees(event.from_price_paise)}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.55, delay: index * 0.07, ease: [0.16, 1, 0.3, 1] }}
    >
      <Link
        href={`/o/${orgSlug}/${event.slug}`}
        className="group block overflow-hidden rounded-lg border border-ink bg-card transition duration-300 hover:-translate-x-1 hover:-translate-y-1 hover:shadow-[6px_6px_0_0_#111]"
      >
        <EventCover event={event} className="aspect-[16/10] border-b border-ink [&_img]:transition [&_img]:duration-700 group-hover:[&_img]:scale-[1.04]" titleSize="text-4xl" />
        <div className="p-5">
          <EventDateLine iso={event.starts_at} />
          <h3 className="poster mt-2 text-[2rem]">{event.title}</h3>
          <p className="mt-1 truncate text-sm text-muted">{event.venue || "Venue to be announced"}</p>
          <div className="perforation mt-5 text-ink/30" />
          <div className="mt-4 flex items-center justify-between">
            <span className="font-semibold">{price}</span>
            <span className="label flex items-center gap-1 text-ink transition group-hover:text-signal">
              Tickets <ArrowUpRight className="size-3.5" />
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export function EventCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-card">
      <div className="aspect-[16/10] skeleton rounded-none" />
      <div className="space-y-3 p-5">
        <div className="h-3 w-1/3 skeleton" />
        <div className="h-8 w-3/4 skeleton" />
        <div className="h-4 w-1/2 skeleton" />
      </div>
    </div>
  );
}

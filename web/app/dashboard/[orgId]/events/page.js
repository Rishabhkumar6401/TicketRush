"use client";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { CalendarPlus } from "lucide-react";
import { api } from "@/lib/api";
import { useOrg } from "@/lib/useOrg";
import { cx } from "@/lib/cx";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { EventRow } from "@/components/dashboard/EventRow";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Empty";

const FILTERS = [
  ["all", "All"],
  ["published", "On sale"],
  ["draft", "Drafts"],
  ["cancelled", "Cancelled"],
];

export default function EventsPage() {
  const { orgId, canEdit } = useOrg();
  const [events, setEvents] = useState(null);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    api(`/orgs/${orgId}/events`).then((data) => setEvents(data.events)).catch(() => setEvents([]));
  }, [orgId]);

  const shown = (events || []).filter((e) => filter === "all" || e.status === filter);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Manage"
        title="Events"
        actions={canEdit && <Button href={`/dashboard/${orgId}/events/new`} variant="signal"><CalendarPlus className="size-4" /> New event</Button>}
      />

      <div className="flex flex-wrap gap-2">
        {FILTERS.map(([key, text]) => {
          const count = key === "all" ? (events || []).length : (events || []).filter((e) => e.status === key).length;
          return (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={cx("rounded-md border px-3.5 py-2 text-sm font-semibold transition", filter === key ? "border-ink bg-ink text-white" : "border-line bg-card hover:border-ink")}
            >
              {text} <span className="ml-1 font-mono text-xs opacity-60">{count}</span>
            </button>
          );
        })}
      </div>

      {events === null ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="h-28 skeleton" />)}</div>
      ) : shown.length === 0 ? (
        <EmptyState icon={CalendarPlus} title="Nothing here" text="No events match this filter." />
      ) : (
        <div className="space-y-3">
          {shown.map((event, i) => (
            <motion.div key={event.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              <EventRow event={event} orgId={orgId} />
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

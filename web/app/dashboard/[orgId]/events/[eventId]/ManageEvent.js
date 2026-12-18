"use client";
// One event, for the organizer team: sales, ticket types, orders and settings, in tabs.
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { toast } from "sonner";
import { ArrowLeft, ExternalLink, Rocket } from "lucide-react";
import { api } from "@/lib/api";
import { useOrg } from "@/lib/useOrg";
import { cx } from "@/lib/cx";
import { EventCover } from "@/components/EventCover";
import { EventDateLine } from "@/components/EventDateLine";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { OverviewTab } from "./OverviewTab";
import { TicketsTab } from "./TicketsTab";
import { OrdersTab } from "./OrdersTab";
import { DetailsTab } from "./DetailsTab";

const TABS = [
  ["overview", "Overview"],
  ["tickets", "Ticket types"],
  ["orders", "Orders"],
  ["details", "Details"],
];

export function ManageEvent() {
  const { eventId } = useParams();
  const { orgId, org, canEdit } = useOrg();
  const router = useRouter();
  const tab = useSearchParams().get("tab") || "overview";
  const [event, setEvent] = useState(null);
  const [publishing, setPublishing] = useState(false);

  const load = useCallback(() => {
    return api(`/orgs/${orgId}/events/${eventId}`)
      .then((data) => setEvent(data.event))
      .catch((err) => {
        toast.error(err.message);
        router.replace(`/dashboard/${orgId}/events`);
      });
  }, [orgId, eventId, router]);

  useEffect(() => {
    load();
  }, [load]);

  if (!event) return <div className="space-y-4"><div className="h-40 skeleton" /><div className="h-96 skeleton" /></div>;

  async function publish() {
    setPublishing(true);
    try {
      await api(`/orgs/${orgId}/events/${eventId}/status`, { method: "POST", body: { status: "published" } });
      toast.success("Published. Tickets are on sale.");
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPublishing(false);
    }
  }

  const goTo = (key) => router.replace(`/dashboard/${orgId}/events/${eventId}?tab=${key}`, { scroll: false });

  return (
    <div className="space-y-6">
      <button onClick={() => router.push(`/dashboard/${orgId}/events`)} className="label flex items-center gap-1.5 text-muted hover:text-ink">
        <ArrowLeft className="size-3.5" /> All events
      </button>

      <div className="flex flex-wrap items-start gap-5 border-b border-ink pb-6">
        <EventCover event={event} className="hidden h-28 w-40 rounded-md border border-ink sm:block" titleSize="text-2xl" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3"><StatusBadge status={event.status} /><EventDateLine iso={event.starts_at} className="text-muted" /></div>
          <h1 className="poster mt-2 text-5xl sm:text-6xl">{event.title}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {event.status === "published" && (
            <Button href={`/o/${org.slug}/${event.slug}`} variant="outline" target="_blank"><ExternalLink className="size-4" /> Public page</Button>
          )}
          {event.status === "draft" && canEdit && (
            <Button variant="signal" onClick={publish} loading={publishing}><Rocket className="size-4" /> Publish</Button>
          )}
        </div>
      </div>

      {event.status === "draft" && (
        <div className="rounded-md border border-dashed border-ink/40 bg-card px-4 py-3 text-sm text-ink-soft">
          This event is a draft: only your team can see it. Add at least one ticket type, then publish.
        </div>
      )}

      <div className="flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map(([key, text]) => (
          <button key={key} onClick={() => goTo(key)} className={cx("relative px-4 py-3 text-sm font-semibold whitespace-nowrap transition", tab === key ? "text-ink" : "text-muted hover:text-ink")}>
            {text}
            {key === "tickets" && <span className="ml-1.5 font-mono text-xs text-faint">{event.ticket_types.length}</span>}
            {tab === key && <motion.span layoutId="event-tab" className="absolute inset-x-0 -bottom-px h-1 bg-signal" />}
          </button>
        ))}
      </div>

      <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        {tab === "overview" && <OverviewTab event={event} />}
        {tab === "tickets" && <TicketsTab event={event} onChange={load} />}
        {tab === "orders" && <OrdersTab event={event} />}
        {tab === "details" && <DetailsTab event={event} onChange={load} />}
      </motion.div>
    </div>
  );
}

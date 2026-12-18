"use client";
import { useEffect, useState } from "react";
import { CalendarPlus, ExternalLink } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useOrg } from "@/lib/useOrg";
import { formatRupeesShort } from "@/lib/format";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { EventRow } from "@/components/dashboard/EventRow";
import { SalesChart } from "@/components/dashboard/SalesChart";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Empty";

export default function OverviewPage() {
  const auth = useAuth();
  const { orgId, org, canEdit } = useOrg();
  const [events, setEvents] = useState(null);
  const [topStats, setTopStats] = useState(null);

  useEffect(() => {
    api(`/orgs/${orgId}/events`).then(async (data) => {
      setEvents(data.events);
      // The chart shows the best-selling live event.
      const top = [...data.events].filter((e) => e.status === "published").sort((a, b) => b.sold - a.sold)[0];
      if (top) setTopStats({ event: top, ...(await api(`/orgs/${orgId}/events/${top.id}/stats`)) });
    }).catch(() => setEvents([]));
  }, [orgId]);

  const live = (events || []).filter((e) => e.status === "published");
  const revenue = (events || []).reduce((sum, e) => sum + e.revenue_paise, 0);
  const sold = (events || []).reduce((sum, e) => sum + e.sold, 0);
  const capacity = live.reduce((sum, e) => sum + e.capacity, 0);
  const liveSold = live.reduce((sum, e) => sum + e.sold, 0);
  const firstName = auth.user?.name.split(" ")[0];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={`Good to see you, ${firstName}`}
        title={org.name}
        actions={
          <>
            <Button href={`/o/${org.slug}`} variant="outline"><ExternalLink className="size-4" /> Public page</Button>
            {canEdit && <Button href={`/dashboard/${orgId}/events/new`} variant="signal"><CalendarPlus className="size-4" /> New event</Button>}
          </>
        }
      />

      {events === null ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="h-36 skeleton" />)}</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Revenue" value={revenue} format={(n) => formatRupeesShort(n)} hint="Paid orders, all events" accent />
          <StatCard label="Tickets sold" value={sold} hint="Across all events" />
          <StatCard label="On sale now" value={live.length} hint={`${events.length} events in total`} />
          <StatCard label="Seats filled" value={capacity ? (liveSold / capacity) * 100 : 0} format={(n) => `${Math.round(n)}%`} hint="Live events" />
        </div>
      )}

      {topStats && (
        <div>
          <h2 className="label mb-3 text-muted">Top event: {topStats.event.title}</h2>
          <SalesChart salesByDay={topStats.sales_by_day} />
        </div>
      )}

      <section>
        <div className="mb-4 flex items-end justify-between">
          <h2 className="poster text-4xl">Events</h2>
          <Button href={`/dashboard/${orgId}/events`} variant="ghost" size="sm">See all</Button>
        </div>
        {events && events.length === 0 ? (
          <EmptyState
            icon={CalendarPlus}
            title="No events yet"
            text="Create your first event, add ticket types and publish it."
            action={canEdit && <Button href={`/dashboard/${orgId}/events/new`} variant="signal">Create an event</Button>}
          />
        ) : (
          <div className="space-y-3">
            {(events || []).slice(0, 5).map((event) => <EventRow key={event.id} event={event} orgId={orgId} />)}
          </div>
        )}
      </section>
    </div>
  );
}

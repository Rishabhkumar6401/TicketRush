"use client";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { api } from "@/lib/api";
import { EventCard, EventCardSkeleton } from "../EventCard";
import { Button } from "../ui/Button";
import { Reveal } from "../ui/Reveal";

const DEMO_ORG = "demo-fest";

export function LiveEvents() {
  const [events, setEvents] = useState(null);

  useEffect(() => {
    api(`/public/orgs/${DEMO_ORG}/events`)
      .then((data) => setEvents(data.events))
      .catch(() => setEvents([]));
  }, []);

  if (events && events.length === 0) return null;

  return (
    <section className="border-b border-ink">
      <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label text-signal-dark">On sale in the demo</p>
            <h2 className="poster mt-4 text-6xl">Book one yourself</h2>
            <p className="mt-3 max-w-lg text-ink-soft">Test payments only. Your QR tickets appear in the app and in the demo inbox within seconds.</p>
          </div>
          <Button href={`/o/${DEMO_ORG}`} variant="outline">All demo events <ArrowRight className="size-4" /></Button>
        </Reveal>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events
            ? events.slice(0, 3).map((event, i) => <EventCard key={event.slug} event={event} orgSlug={DEMO_ORG} index={i} />)
            : [0, 1, 2].map((i) => <EventCardSkeleton key={i} />)}
        </div>
      </div>
    </section>
  );
}

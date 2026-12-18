"use client";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { CalendarX2, Share2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { EventCard, EventCardSkeleton } from "@/components/EventCard";
import { EmptyState } from "@/components/ui/Empty";
import { Button } from "@/components/ui/Button";
import { Footer } from "@/components/Footer";

export function OrgPage({ orgSlug }) {
  const [page, setPage] = useState(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    api(`/public/orgs/${orgSlug}/events`)
      .then(setPage)
      .catch(() => setNotFound(true));
  }, [orgSlug]);

  if (notFound) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-24">
        <EmptyState icon={CalendarX2} title="We couldn't find this organizer" text="Check the link, or browse the demo events." action={<Button href="/o/demo-fest">See demo events</Button>} />
      </main>
    );
  }

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy the link");
    }
  };

  return (
    <>
      <main>
        <section className="border-b border-ink">
          <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-6 px-4 py-16 sm:px-6">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <p className="label text-signal-dark">Organizer</p>
              {page ? (
                <h1 className="poster mt-3 text-7xl sm:text-8xl">{page.organization.name}</h1>
              ) : (
                <div className="mt-3 h-20 w-96 max-w-full skeleton" />
              )}
              <p className="label mt-4 text-muted">
                {page ? `${page.events.length} upcoming ${page.events.length === 1 ? "event" : "events"}` : "Loading events"}
              </p>
            </motion.div>
            <Button variant="outline" onClick={share}><Share2 className="size-4" /> Copy link</Button>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          {page && page.events.length === 0 ? (
            <EmptyState icon={CalendarX2} title="No upcoming events" text="New events show up here as soon as they're published." />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {page
                ? page.events.map((event, i) => <EventCard key={event.slug} event={event} orgSlug={orgSlug} index={i} />)
                : [0, 1, 2].map((i) => <EventCardSkeleton key={i} />)}
            </div>
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}

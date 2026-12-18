"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { CalendarDays, CalendarX2, Clock, MapPin, Minus, Plus, ShieldCheck } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDate, formatDateTime, formatRupees, formatTime } from "@/lib/format";
import { cx } from "@/lib/cx";
import { EventCover } from "@/components/EventCover";
import { SeatMeter, scarcityLabel } from "@/components/SeatMeter";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Empty";
import { Footer } from "@/components/Footer";

const REFRESH_MS = 5000; // seats left is live: re-read it every 5 s
const MAX_PER_ORDER = 10;

export function EventPage({ orgSlug, eventSlug }) {
  const [event, setEvent] = useState(null);
  const [missing, setMissing] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [quantity, setQuantity] = useState(1);

  const load = useCallback(() => {
    return api(`/public/orgs/${orgSlug}/events/${eventSlug}`)
      .then((data) => setEvent(data.event))
      .catch(() => setMissing(true));
  }, [orgSlug, eventSlug]);

  useEffect(() => {
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  // Pick the first ticket type you can buy.
  useEffect(() => {
    if (event && !selectedId) {
      const first = event.ticket_types.find((type) => type.on_sale && type.seats_left > 0);
      if (first) setSelectedId(first.id);
    }
  }, [event, selectedId]);

  if (missing) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-24">
        <EmptyState icon={CalendarX2} title="Event not found" text="It may have ended or the link is wrong." action={<Button href={`/o/${orgSlug}`}>See all events</Button>} />
      </main>
    );
  }
  if (!event) return <EventSkeleton />;

  const selected = event.ticket_types.find((type) => type.id === selectedId);

  return (
    <>
      <main>
        <EventCover event={event} className="h-[38vh] min-h-64 border-b border-ink sm:h-[46vh]" titleSize="text-[7rem]" />

        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_26rem] lg:gap-14 lg:py-14">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <Link href={`/o/${event.org_slug}`} className="label text-muted hover:text-signal">{event.org_name}</Link>
            <h1 className="poster mt-3 text-6xl sm:text-7xl lg:text-8xl">{event.title}</h1>

            <dl className="mt-8 grid border-y border-ink sm:grid-cols-3">
              <Fact icon={CalendarDays} label="Date" value={formatDate(event.starts_at)} />
              <Fact icon={Clock} label="Time" value={`${formatTime(event.starts_at)} to ${formatTime(event.ends_at)}`} border />
              <Fact icon={MapPin} label="Venue" value={event.venue || "To be announced"} border />
            </dl>

            {event.description && (
              <div className="mt-10">
                <h2 className="label text-muted">About this event</h2>
                <p className="mt-3 max-w-2xl whitespace-pre-line text-lg leading-relaxed text-ink-soft">{event.description}</p>
              </div>
            )}

            <div className="mt-10 grid max-w-2xl gap-3 sm:grid-cols-2">
              <Assurance title="Seats held for 10 minutes" text="Book first, then pay. If you don't finish, the seats go to the next fan." />
              <Assurance title="Charged once" text="Clicking twice or refreshing never creates a second order or charge." />
            </div>
          </motion.div>

          <BookingBox
            event={event}
            selected={selected}
            selectedId={selectedId}
            onSelect={(id) => {
              setSelectedId(id);
              setQuantity(1);
            }}
            quantity={quantity}
            setQuantity={setQuantity}
            onSoldOut={load}
          />
        </div>
      </main>
      <Footer />
    </>
  );
}

function BookingBox({ event, selected, selectedId, onSelect, quantity, setQuantity, onSoldOut }) {
  const auth = useAuth();
  const router = useRouter();
  const [booking, setBooking] = useState(false);
  // One key per booking attempt: a retry after a network error sends the same key,
  // so the API returns the first order instead of creating a second one.
  const idempotencyKey = useRef(null);

  const maxQuantity = selected ? Math.max(1, Math.min(MAX_PER_ORDER, selected.seats_left)) : 1;
  const total = selected ? selected.price_paise * quantity : 0;

  useEffect(() => {
    idempotencyKey.current = null; // a different choice is a new attempt
  }, [selectedId, quantity]);

  async function book() {
    if (auth.status !== "authenticated") {
      toast("Log in to book. We'll bring you right back.");
      router.push(`/login?next=${encodeURIComponent(`/o/${event.org_slug}/${event.slug}`)}`);
      return;
    }
    idempotencyKey.current ??= crypto.randomUUID();
    setBooking(true);
    try {
      const { order } = await api("/orders", {
        method: "POST",
        body: { ticket_type_id: selected.id, quantity },
        headers: { "Idempotency-Key": idempotencyKey.current },
      });
      router.push(`/checkout/${order.id}`);
    } catch (err) {
      toast.error(err.message);
      if (err.code === "SOLD_OUT") onSoldOut();
      setBooking(false);
    }
  }

  return (
    <motion.aside
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.1 }}
      className="lg:sticky lg:top-24 lg:self-start"
    >
      <div className="overflow-hidden rounded-lg border border-ink bg-card shadow-[6px_6px_0_0_#111]">
        <div className="flex items-center justify-between border-b border-ink px-5 py-4">
          <h2 className="poster text-3xl">Tickets</h2>
          <span className="label flex items-center gap-1.5 text-go">
            <span className="size-1.5 animate-pulse rounded-full bg-go" /> Live seats
          </span>
        </div>

        <div className="divide-y divide-line">
          {event.ticket_types.map((type) => (
            <TicketTypeRow key={type.id} type={type} selected={type.id === selectedId} onSelect={() => onSelect(type.id)} />
          ))}
        </div>

        <div className="border-t border-dashed border-ink/40 bg-paper/60 p-5">
          <div className="flex items-center justify-between">
            <span className="label text-muted">Quantity</span>
            <div className="flex items-center rounded-md border border-ink bg-card">
              <StepButton onClick={() => setQuantity((q) => Math.max(1, q - 1))} disabled={!selected || quantity <= 1} label="Fewer">
                <Minus className="size-4" />
              </StepButton>
              <span className="w-10 text-center font-mono font-semibold tabular-nums">{quantity}</span>
              <StepButton onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))} disabled={!selected || quantity >= maxQuantity} label="More">
                <Plus className="size-4" />
              </StepButton>
            </div>
          </div>

          <div className="mt-5 flex items-end justify-between">
            <span className="label text-muted">Total</span>
            <AnimatePresence mode="popLayout">
              <motion.span
                key={total}
                initial={{ y: -14, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 14, opacity: 0 }}
                className="poster text-5xl"
              >
                {selected ? formatRupees(total) : "-"}
              </motion.span>
            </AnimatePresence>
          </div>

          <Button variant="signal" size="lg" className="mt-5 w-full" disabled={!selected} loading={booking} onClick={book}>
            {selected ? "Hold my seats" : "Pick a ticket"}
          </Button>
          <p className="mt-3 flex items-start gap-2 text-xs text-muted">
            <ShieldCheck className="mt-px size-4 shrink-0 text-ink" />
            Seats are held for 10 minutes while you pay. Up to 10 tickets of each type per person.
          </p>
        </div>
      </div>
    </motion.aside>
  );
}

function TicketTypeRow({ type, selected, onSelect }) {
  const soldOut = type.seats_left <= 0;
  const notYet = !type.on_sale;
  const disabled = soldOut || notYet;
  const scarcity = scarcityLabel(type.seats_left, type.capacity);

  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      className={cx(
        "relative block w-full px-5 py-4 text-left transition",
        selected ? "bg-ink text-white" : "hover:bg-paper",
        disabled && "cursor-not-allowed opacity-55",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-semibold">{type.name}</div>
          <div className="mt-1.5">
            {notYet ? (
              <Badge tone="plain">Sales open {formatDateTime(type.sales_start_at)}</Badge>
            ) : (
              <Badge tone={selected && scarcity.tone === "go" ? "ink" : scarcity.tone} className={selected ? "!border-white/40" : ""}>
                {scarcity.text}
              </Badge>
            )}
          </div>
        </div>
        <div className="poster text-3xl">{formatRupees(type.price_paise)}</div>
      </div>
      {!notYet && (
        <SeatMeter taken={type.capacity - type.seats_left} capacity={type.capacity} dark={selected} className="mt-3" />
      )}
    </button>
  );
}

function StepButton({ children, label, ...props }) {
  return (
    <button type="button" aria-label={label} className="grid size-10 place-items-center text-ink transition hover:bg-paper disabled:opacity-30" {...props}>
      {children}
    </button>
  );
}

function Fact({ icon: Icon, label, value, border }) {
  return (
    <div className={cx("py-4", border && "sm:border-l sm:border-ink sm:pl-5", !border && "sm:pr-5")}>
      <dt className="label flex items-center gap-1.5 text-muted"><Icon className="size-3.5" /> {label}</dt>
      <dd className="mt-1.5 font-semibold">{value}</dd>
    </div>
  );
}

function Assurance({ title, text }) {
  return (
    <div className="rounded-md border border-line bg-card p-4">
      <div className="font-semibold">{title}</div>
      <p className="mt-1 text-sm text-muted">{text}</p>
    </div>
  );
}

function EventSkeleton() {
  return (
    <main>
      <div className="h-[38vh] skeleton rounded-none sm:h-[46vh]" />
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_26rem]">
        <div className="space-y-4">
          <div className="h-4 w-40 skeleton" />
          <div className="h-24 w-3/4 skeleton" />
          <div className="h-20 w-full skeleton" />
        </div>
        <div className="h-96 skeleton" />
      </div>
    </main>
  );
}

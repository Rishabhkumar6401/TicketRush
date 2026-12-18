"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, Ticket as TicketIcon } from "lucide-react";
import { api } from "@/lib/api";
import { useRequireAuth } from "@/lib/auth";
import { formatDateTime, formatRupees } from "@/lib/format";
import { useNow } from "@/lib/useNow";
import { cx } from "@/lib/cx";
import { TicketCard } from "@/components/TicketCard";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Empty";

export function MyTickets() {
  const auth = useRequireAuth();
  const [tickets, setTickets] = useState(null);
  const [orders, setOrders] = useState(null);
  const [tab, setTab] = useState("upcoming");

  useEffect(() => {
    if (auth.status !== "authenticated") return;
    api("/tickets").then((data) => setTickets(data.tickets)).catch(() => setTickets([]));
    api("/orders").then((data) => setOrders(data.orders)).catch(() => setOrders([]));
  }, [auth.status]);

  const now = Date.now();
  const upcoming = (tickets || []).filter((t) => new Date(t.ends_at) > now && t.status === "valid" && t.event_status !== "cancelled");
  const other = (tickets || []).filter((t) => !upcoming.includes(t));
  const waiting = (orders || []).filter((o) => o.status === "held");

  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label text-muted">{auth.user ? auth.user.name : "Your account"}</p>
          <h1 className="poster mt-2 text-7xl">My tickets</h1>
        </div>
        <Button href="/o/demo-fest" variant="outline">Find events <ArrowRight className="size-4" /></Button>
      </div>

      {waiting.length > 0 && (
        <div className="mt-8 space-y-3">
          {waiting.map((order) => <HeldOrder key={order.id} order={order} />)}
        </div>
      )}

      <div className="mt-10 flex gap-1 border-b border-ink">
        {[["upcoming", `Upcoming (${upcoming.length})`], ["other", `Past and void (${other.length})`], ["orders", `Orders (${orders ? orders.length : 0})`]].map(([key, text]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={cx("relative px-4 py-3 text-sm font-semibold transition", tab === key ? "text-ink" : "text-muted hover:text-ink")}
          >
            {text}
            {tab === key && <motion.span layoutId="tickets-tab" className="absolute inset-x-0 -bottom-px h-1 bg-signal" />}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {tickets === null ? (
          <div className="grid gap-6 md:grid-cols-2">{[0, 1].map((i) => <div key={i} className="h-60 skeleton" />)}</div>
        ) : tab === "orders" ? (
          <OrdersTable orders={orders || []} />
        ) : (
          <TicketGrid tickets={tab === "upcoming" ? upcoming : other} />
        )}
      </div>
    </main>
  );
}

function TicketGrid({ tickets }) {
  if (tickets.length === 0) {
    return (
      <EmptyState
        icon={TicketIcon}
        title="No tickets here yet"
        text="Book a demo event with a test payment and your signed QR tickets will appear here."
        action={<Button href="/o/demo-fest" variant="signal">Browse demo events</Button>}
      />
    );
  }
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {tickets.map((ticket, i) => (
        <motion.div key={ticket.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.05 }}>
          <TicketCard ticket={ticket} />
        </motion.div>
      ))}
    </div>
  );
}

// An order still waiting for payment: the countdown and a button back to checkout.
function HeldOrder({ order }) {
  const now = useNow();
  const msLeft = new Date(order.hold_expires_at).getTime() - now;
  if (msLeft <= 0) return null;
  const seconds = Math.floor(msLeft / 1000);

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-warn bg-warn/10 px-5 py-4">
      <div>
        <div className="font-semibold">{order.event_title}: {order.ticket_type_name} x {order.quantity}</div>
        <div className="text-sm text-ink-soft">
          Seats held for <span className="font-mono font-semibold">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</span> more. Pay to get your tickets.
        </div>
      </div>
      <Button href={`/checkout/${order.id}`} variant="signal">Complete payment</Button>
    </div>
  );
}

function OrdersTable({ orders }) {
  if (orders.length === 0) {
    return <EmptyState icon={TicketIcon} title="No orders yet" />;
  }
  return (
    <div className="overflow-x-auto rounded-lg border border-ink bg-card">
      <table className="w-full min-w-[40rem] text-sm">
        <thead>
          <tr className="label border-b border-ink text-left text-muted">
            <th className="px-5 py-3 font-medium">Event</th>
            <th className="px-5 py-3 font-medium">Tickets</th>
            <th className="px-5 py-3 font-medium">Amount</th>
            <th className="px-5 py-3 font-medium">Status</th>
            <th className="px-5 py-3 font-medium">Booked</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {orders.map((order) => (
            <tr key={order.id} className="hover:bg-paper/60">
              <td className="px-5 py-3.5">
                <Link href={order.status === "held" ? `/checkout/${order.id}` : `/o/${order.org_slug}/${order.event_slug}`} className="font-semibold hover:text-signal">
                  {order.event_title}
                </Link>
              </td>
              <td className="px-5 py-3.5">{order.ticket_type_name} x {order.quantity}</td>
              <td className="px-5 py-3.5 font-mono">{formatRupees(order.amount_paise)}</td>
              <td className="px-5 py-3.5"><StatusBadge status={order.status} /></td>
              <td className="px-5 py-3.5 text-muted">{formatDateTime(order.created_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

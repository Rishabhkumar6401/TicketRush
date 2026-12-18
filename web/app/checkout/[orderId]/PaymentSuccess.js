"use client";
// After payment: confetti in the brand colours, then the buyer's real tickets with QR codes.
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import confetti from "canvas-confetti";
import { Mail } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { TicketCard } from "@/components/TicketCard";

export function PaymentSuccess({ order }) {
  const [tickets, setTickets] = useState(null);

  useEffect(() => {
    const colors = ["#ff4f1f", "#111111", "#ffffff", "#d6f04a"];
    confetti({ particleCount: 140, spread: 80, origin: { y: 0.35 }, colors });
    setTimeout(() => confetti({ particleCount: 80, angle: 60, spread: 60, origin: { x: 0 }, colors }), 250);
    setTimeout(() => confetti({ particleCount: 80, angle: 120, spread: 60, origin: { x: 1 }, colors }), 400);

    api("/tickets")
      .then((data) => setTickets(data.tickets.filter((ticket) => ticket.order_id === order.id)))
      .catch(() => setTickets([]));
  }, [order.id]);

  return (
    <main className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 18 }}>
        <p className="label text-go">Payment confirmed</p>
        <h1 className="poster mt-2 text-7xl sm:text-8xl">You&apos;re in</h1>
        <p className="mt-4 flex items-center gap-2 text-ink-soft">
          <Mail className="size-4" /> Your {order.quantity === 1 ? "ticket is" : `${order.quantity} tickets are`} below and on the way to your inbox.
        </p>
      </motion.div>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {tickets === null
          ? [0, 1].slice(0, Math.min(2, order.quantity)).map((i) => <div key={i} className="h-64 skeleton" />)
          : tickets.map((ticket, i) => (
              <motion.div key={ticket.id} initial={{ opacity: 0, y: 40, rotate: i % 2 ? 2 : -2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ delay: 0.3 + i * 0.12, type: "spring", stiffness: 120, damping: 16 }}>
                <TicketCard ticket={ticket} />
              </motion.div>
            ))}
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Button href="/tickets" size="lg">All my tickets</Button>
        <Button href={`/o/${order.org_slug}`} size="lg" variant="outline">More events</Button>
      </div>
    </main>
  );
}

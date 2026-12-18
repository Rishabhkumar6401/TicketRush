"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { toast } from "sonner";
import { ArrowRight, CalendarDays, MapPin, TimerOff } from "lucide-react";
import { api } from "@/lib/api";
import { useRequireAuth } from "@/lib/auth";
import { formatDateTime, formatRupees } from "@/lib/format";
import { useNow } from "@/lib/useNow";
import { EventCover } from "@/components/EventCover";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Empty";
import { StatusBadge } from "@/components/ui/Badge";
import { HoldTimer } from "./HoldTimer";
import { TestPaymentSheet } from "./TestPaymentSheet";
import { PaymentSuccess } from "./PaymentSuccess";
import { openRazorpay } from "./razorpay";

export function Checkout({ orderId }) {
  const auth = useRequireAuth();
  const router = useRouter();
  const now = useNow();
  const [order, setOrder] = useState(null);
  const [failed, setFailed] = useState(false);
  const [paying, setPaying] = useState(false);
  const [testSheet, setTestSheet] = useState(null); // the checkout details while the test sheet is open

  const load = useCallback(() => {
    return api(`/orders/${orderId}`)
      .then((data) => setOrder(data.order))
      .catch(() => setFailed(true));
  }, [orderId]);

  useEffect(() => {
    if (auth.status === "authenticated") load();
  }, [auth.status, load]);

  if (failed) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-24">
        <EmptyState icon={TimerOff} title="Order not found" text="It may belong to another account." action={<Button href="/tickets">My tickets</Button>} />
      </main>
    );
  }
  if (!order) {
    return <main className="mx-auto max-w-5xl px-4 py-16"><div className="h-[28rem] skeleton" /></main>;
  }

  if (order.status === "paid") return <PaymentSuccess order={order} />;

  const msLeft = new Date(order.hold_expires_at).getTime() - now;
  const holdOver = order.status !== "held" || msLeft <= 0;

  async function pay() {
    setPaying(true);
    try {
      const { order: updated, checkout } = await api(`/orders/${order.id}/pay`, { method: "POST" });
      if (!checkout) {
        setOrder(updated); // free tickets: paid already
        return;
      }
      if (checkout.fake) {
        setTestSheet(checkout);
        return;
      }
      openRazorpay({
        checkout,
        order,
        user: auth.user,
        onPaid: async (payment) => {
          const { order: paid } = await api(`/orders/${order.id}/verify-payment`, { method: "POST", body: payment });
          setOrder(paid);
        },
        onClose: () => setPaying(false),
      });
    } catch (err) {
      toast.error(err.message);
      setPaying(false);
      load();
    }
  }

  async function cancelHold() {
    try {
      await api(`/orders/${order.id}/cancel`, { method: "POST" });
      toast.success("Hold cancelled, the seats are back on sale");
      router.push(`/o/${order.org_slug}/${order.event_slug}`);
    } catch (err) {
      toast.error(err.message);
    }
  }

  const event = { title: order.event_title, slug: order.event_slug, cover_image_url: order.event_cover_image_url };

  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:py-16">
      <p className="label text-muted">Checkout</p>
      <h1 className="poster mt-2 text-6xl sm:text-7xl">{holdOver ? "This hold has ended" : "Almost yours"}</h1>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_22rem]">
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="overflow-hidden rounded-lg border border-ink bg-card"
        >
          <EventCover event={event} className="h-44 border-b border-ink" titleSize="text-6xl" />
          <div className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="poster text-4xl">{order.event_title}</h2>
                <div className="mt-2 space-y-1 text-sm text-muted">
                  <div className="flex items-center gap-2"><CalendarDays className="size-4" /> {formatDateTime(order.event_starts_at)}</div>
                  <div className="flex items-center gap-2"><MapPin className="size-4" /> {order.event_venue || "Venue to be announced"}</div>
                </div>
              </div>
              <StatusBadge status={holdOver && order.status === "held" ? "expired" : order.status} />
            </div>

            <div className="perforation my-6 text-ink/30" />

            <dl className="space-y-3 text-sm">
              <Line label={`${order.ticket_type_name} x ${order.quantity}`} value={formatRupees(order.price_paise * order.quantity)} />
              <Line label="Booking fee" value="₹0" />
            </dl>
            <div className="mt-5 flex items-end justify-between border-t border-ink pt-5">
              <span className="label text-muted">Total</span>
              <span className="poster text-5xl">{formatRupees(order.amount_paise)}</span>
            </div>
          </div>
        </motion.section>

        <motion.aside initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="lg:self-start">
          {holdOver ? (
            <div className="rounded-lg border border-ink bg-card p-6 text-center">
              <TimerOff className="mx-auto size-10 text-signal" />
              <p className="mt-4 text-ink-soft">
                {order.status === "cancelled" ? "You cancelled this hold." : "The 10 minutes ran out and the seats went back on sale."}{" "}
                If tickets are left, you can book again.
              </p>
              <Button href={`/o/${order.org_slug}/${order.event_slug}`} className="mt-6 w-full">Book again</Button>
            </div>
          ) : (
            <div className="rounded-lg border border-ink bg-card p-6 shadow-[6px_6px_0_0_#111]">
              <HoldTimer msLeft={msLeft} />
              <Button variant="signal" size="lg" className="mt-6 w-full" loading={paying} onClick={pay}>
                {order.amount_paise === 0 ? "Get my free tickets" : `Pay ${formatRupees(order.amount_paise)}`} <ArrowRight className="size-4" />
              </Button>
              <p className="mt-3 text-center text-xs text-muted">UPI, cards and netbanking via Razorpay</p>
              <button onClick={cancelHold} className="mt-5 w-full text-center text-sm text-muted underline-offset-4 hover:text-stop hover:underline">
                Release my seats
              </button>
            </div>
          )}
        </motion.aside>
      </div>

      <TestPaymentSheet
        checkout={testSheet}
        order={order}
        onClose={() => {
          setTestSheet(null);
          setPaying(false);
        }}
        onPaid={(paid) => {
          setTestSheet(null);
          setOrder(paid);
        }}
      />
    </main>
  );
}

function Line({ label, value }) {
  return (
    <div className="flex justify-between">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}

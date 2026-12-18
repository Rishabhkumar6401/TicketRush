"use client";
import { useState } from "react";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";
import { api } from "@/lib/api";
import { useOrg } from "@/lib/useOrg";
import { EventForm } from "@/components/dashboard/EventForm";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

export function DetailsTab({ event, onChange }) {
  const { orgId, org, canEdit } = useOrg();
  const [confirming, setConfirming] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [paidOrders, setPaidOrders] = useState(null);

  if (event.status === "cancelled") {
    return <p className="rounded-md border border-line bg-card p-5 text-ink-soft">This event was cancelled. Every paid order was refunded and its tickets no longer work.</p>;
  }
  if (!canEdit) {
    return <p className="rounded-md border border-line bg-card p-5 text-ink-soft">Only owners and staff can change event details.</p>;
  }

  async function save(values) {
    try {
      await api(`/orgs/${orgId}/events/${event.id}`, { method: "PATCH", body: values });
      toast.success("Saved");
      await onChange();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function askToCancel() {
    setConfirming(true);
    const { orders } = await api(`/orgs/${orgId}/events/${event.id}/orders`).catch(() => ({ orders: [] }));
    setPaidOrders(orders.filter((order) => order.status === "paid").length);
  }

  async function cancelEvent() {
    setCancelling(true);
    try {
      const { event: cancelled } = await api(`/orgs/${orgId}/events/${event.id}/status`, { method: "POST", body: { status: "cancelled" } });
      toast.success(`Event cancelled. ${cancelled.refunds_started} refunds started.`);
      setConfirming(false);
      await onChange();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div className="space-y-12">
      <EventForm initial={event} onSubmit={save} submitText="Save changes" orgSlug={org.slug} />

      <div className="rounded-lg border border-stop bg-stop/5 p-6">
        <h3 className="poster flex items-center gap-2 text-3xl text-stop"><AlertTriangle className="size-6" /> Cancel this event</h3>
        <p className="mt-2 max-w-xl text-sm text-ink-soft">
          Every paid order is refunded automatically, every ticket stops working and buyers get an email. This can&apos;t be undone.
        </p>
        <Button variant="danger" className="mt-5" onClick={askToCancel}>Cancel event</Button>
      </div>

      <Modal open={confirming} onOpenChange={setConfirming} title="Cancel the event?" description={event.title}>
        <p className="text-sm text-ink-soft">
          {paidOrders === null ? "Counting paid orders..." : `${paidOrders} paid ${paidOrders === 1 ? "order" : "orders"} will be refunded. Open holds end now.`}
        </p>
        <div className="mt-6 flex gap-2">
          <Button variant="danger" loading={cancelling} onClick={cancelEvent} className="flex-1">Yes, cancel and refund</Button>
          <Button variant="outline" onClick={() => setConfirming(false)}>Keep it</Button>
        </div>
      </Modal>
    </div>
  );
}

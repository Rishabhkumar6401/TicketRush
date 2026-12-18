"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Receipt, Search } from "lucide-react";
import { api } from "@/lib/api";
import { useOrg } from "@/lib/useOrg";
import { formatDateTime, formatRupees } from "@/lib/format";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/Empty";

export function OrdersTab({ event }) {
  const { orgId, isOwner, canEdit } = useOrg();
  const [orders, setOrders] = useState(null);
  const [query, setQuery] = useState("");
  const [refunding, setRefunding] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () => api(`/orgs/${orgId}/events/${event.id}/orders`).then((data) => setOrders(data.orders));

  useEffect(() => {
    if (canEdit) load().catch(() => setOrders([]));
    else setOrders([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId, event.id, canEdit]);

  if (!canEdit) {
    return <EmptyState icon={Receipt} title="Owners and staff only" text="Gate scanners can't see buyers' orders." />;
  }
  if (!orders) return <div className="h-80 skeleton" />;

  const text = query.trim().toLowerCase();
  const shown = orders.filter((order) => !text || order.buyer_name.toLowerCase().includes(text) || order.buyer_email.toLowerCase().includes(text));

  async function refund() {
    setBusy(true);
    try {
      await api(`/orgs/${orgId}/orders/${refunding.id}/refund`, { method: "POST" });
      toast.success("Refund started. The buyer gets an email when it's done.");
      setRefunding(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="relative max-w-sm">
        <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
        <Input className="pl-10" placeholder="Search buyer name or email" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      {shown.length === 0 ? (
        <EmptyState icon={Receipt} title="No orders" text={orders.length ? "No buyer matches your search." : "Orders appear here as soon as people book."} />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-ink bg-card">
          <table className="w-full min-w-[48rem] text-sm">
            <thead>
              <tr className="label border-b border-ink text-left text-muted">
                <th className="px-5 py-3 font-medium">Buyer</th>
                <th className="px-5 py-3 font-medium">Tickets</th>
                <th className="px-5 py-3 font-medium">Amount</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Booked</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {shown.map((order) => (
                <tr key={order.id} className="hover:bg-paper/60">
                  <td className="px-5 py-3">
                    <div className="font-semibold">{order.buyer_name}</div>
                    <div className="text-xs text-muted">{order.buyer_email}</div>
                  </td>
                  <td className="px-5 py-3">{order.ticket_type_name} x {order.quantity}</td>
                  <td className="px-5 py-3 font-mono">{formatRupees(order.amount_paise)}</td>
                  <td className="px-5 py-3"><StatusBadge status={order.status} /></td>
                  <td className="px-5 py-3 text-muted">{formatDateTime(order.created_at)}</td>
                  <td className="px-5 py-3 text-right">
                    {isOwner && order.status === "paid" && (
                      <Button size="sm" variant="danger" onClick={() => setRefunding(order)}>Refund</Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-muted">Showing the latest {orders.length} orders. Only owners can refund.</p>

      <Modal
        open={Boolean(refunding)}
        onOpenChange={(open) => !open && setRefunding(null)}
        title="Refund this order?"
        description={refunding ? `${refunding.buyer_name}, ${refunding.ticket_type_name} x ${refunding.quantity}, ${formatRupees(refunding.amount_paise)}` : ""}
      >
        <ul className="space-y-2 text-sm text-ink-soft">
          <li>The tickets stop working at the gate right away.</li>
          <li>The seats go back on sale.</li>
          <li>The money is sent back through Razorpay; failed attempts retry on their own.</li>
        </ul>
        <div className="mt-6 flex gap-2">
          <Button variant="danger" loading={busy} onClick={refund} className="flex-1">Refund {refunding && formatRupees(refunding.amount_paise)}</Button>
          <Button variant="outline" onClick={() => setRefunding(null)}>Keep it</Button>
        </div>
      </Modal>
    </div>
  );
}

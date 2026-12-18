"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { useOrg } from "@/lib/useOrg";
import { formatDateTime, formatRupees } from "@/lib/format";
import { SeatMeter } from "@/components/SeatMeter";
import { TicketTypeForm } from "@/components/dashboard/TicketTypeForm";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/Empty";

export function TicketsTab({ event, onChange }) {
  const { orgId, canEdit } = useOrg();
  const [editing, setEditing] = useState(null); // null, "new", or a ticket type
  const base = `/orgs/${orgId}/events/${event.id}/ticket-types`;
  const cancelled = event.status === "cancelled";

  async function save(values) {
    try {
      if (editing === "new") {
        await api(base, { method: "POST", body: values });
        toast.success("Ticket type added");
      } else {
        await api(`${base}/${editing.id}`, { method: "PATCH", body: values });
        toast.success("Ticket type updated");
      }
      setEditing(null);
      await onChange();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function remove(type) {
    if (!window.confirm(`Delete "${type.name}"?`)) return;
    try {
      await api(`${base}/${type.id}`, { method: "DELETE" });
      toast.success("Ticket type deleted");
      await onChange();
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">Each type has its own price, seat limit and sales window.</p>
        {canEdit && !cancelled && <Button variant="signal" onClick={() => setEditing("new")}><Plus className="size-4" /> Add ticket type</Button>}
      </div>

      {event.ticket_types.length === 0 ? (
        <EmptyState icon={Plus} title="No ticket types" text="Add one, like a free entry, a general pass or a VIP pass." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {event.ticket_types.map((type) => (
            <div key={type.id} className="rounded-lg border border-ink bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-semibold">{type.name}</div>
                  <div className="poster mt-1 text-4xl">{formatRupees(type.price_paise)}</div>
                </div>
                {canEdit && !cancelled && (
                  <div className="flex gap-1">
                    <IconButton label="Edit" onClick={() => setEditing(type)}><Pencil className="size-4" /></IconButton>
                    {event.status === "draft" && <IconButton label="Delete" onClick={() => remove(type)}><Trash2 className="size-4" /></IconButton>}
                  </div>
                )}
              </div>
              <SeatMeter taken={type.reserved} capacity={type.capacity} className="mt-4" />
              <div className="mt-2 flex justify-between font-mono text-xs text-muted">
                <span>{type.reserved} taken</span>
                <span>{type.capacity} seats</span>
              </div>
              <div className="mt-4 border-t border-dashed border-ink/30 pt-3 text-xs text-muted">
                {type.sales_start_at ? `Sales open ${formatDateTime(type.sales_start_at)}` : "On sale as soon as the event is published"}
                {type.sales_end_at && `, close ${formatDateTime(type.sales_end_at)}`}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={editing !== null} onOpenChange={(open) => !open && setEditing(null)} title={editing === "new" ? "New ticket type" : "Edit ticket type"}>
        {editing !== null && (
          <TicketTypeForm
            initial={editing === "new" ? {} : editing}
            minCapacity={editing === "new" ? 1 : Math.max(1, editing.reserved)}
            onSubmit={save}
            submitText={editing === "new" ? "Add ticket type" : "Save changes"}
          />
        )}
      </Modal>
    </div>
  );
}

function IconButton({ children, label, onClick }) {
  return (
    <button onClick={onClick} aria-label={label} className="grid size-9 place-items-center rounded-md border border-line text-ink-soft transition hover:border-ink hover:text-ink">
      {children}
    </button>
  );
}

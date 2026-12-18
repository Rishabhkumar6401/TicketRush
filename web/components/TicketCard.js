"use client";
// One ticket, drawn like a paper ticket. Tapping it opens a large QR for the gate.
import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Maximize2, Sun } from "lucide-react";
import { cx } from "@/lib/cx";
import { EventDateLine } from "./EventDateLine";
import { StatusBadge } from "./ui/Badge";
import { Ticket } from "./ui/Ticket";
import { Modal } from "./ui/Modal";

export function TicketCard({ ticket }) {
  const [open, setOpen] = useState(false);
  const valid = ticket.status === "valid" && ticket.event_status !== "cancelled";

  const stub = (
    <button
      type="button"
      onClick={() => valid && setOpen(true)}
      disabled={!valid}
      className="group flex h-full w-36 flex-col items-center justify-center gap-2 p-4 sm:w-40"
      aria-label="Show QR code"
    >
      {valid ? (
        <>
          <div className="relative">
            <QRCodeSVG value={ticket.code} size={104} level="M" />
            <span className="absolute inset-0 grid place-items-center bg-card/85 opacity-0 transition group-hover:opacity-100">
              <Maximize2 className="size-5" />
            </span>
          </div>
          <span className="label text-muted">Tap to enlarge</span>
        </>
      ) : (
        <span className="poster -rotate-12 rounded-sm border-[3px] border-muted px-2 text-3xl text-muted">Void</span>
      )}
    </button>
  );

  return (
    <>
      <Ticket stub={stub} className={cx(!valid && "opacity-70")}>
        <div className="flex h-full flex-col p-5">
          <div className="flex items-start justify-between gap-3">
            <EventDateLine iso={ticket.starts_at} />
            <StatusBadge status={ticket.event_status === "cancelled" ? "cancelled" : ticket.status} />
          </div>
          <h3 className="poster mt-2 text-4xl">{ticket.event_title}</h3>
          <p className="mt-1 text-sm text-muted">{ticket.venue || "Venue to be announced"}</p>
          <div className="mt-auto grid grid-cols-2 gap-3 border-t border-dashed border-ink/30 pt-4">
            <Info label="Ticket" value={ticket.ticket_type_name} />
            <Info label="Seat" value={`${ticket.seat_number} of ${ticket.tickets_in_order}`} />
          </div>
        </div>
      </Ticket>

      <Modal open={open} onOpenChange={setOpen} title={ticket.event_title} description={`${ticket.ticket_type_name}, ticket ${ticket.seat_number} of ${ticket.tickets_in_order}`}>
        <div className="flex flex-col items-center">
          <div className="rounded-md border border-ink bg-white p-4">
            <QRCodeSVG value={ticket.code || ""} size={260} level="M" />
          </div>
          <p className="mt-4 flex items-center gap-2 text-sm text-muted"><Sun className="size-4" /> Turn your screen brightness up at the gate</p>
          <p className="mt-3 w-full break-all rounded-md bg-paper p-3 font-mono text-[10px] leading-relaxed text-ink-soft">{ticket.code}</p>
        </div>
      </Modal>
    </>
  );
}

function Info({ label, value }) {
  return (
    <div>
      <div className="label text-muted">{label}</div>
      <div className="mt-0.5 truncate font-semibold">{value}</div>
    </div>
  );
}

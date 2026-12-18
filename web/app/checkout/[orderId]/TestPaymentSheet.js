"use client";
// Local development has no Razorpay keys, so the API runs payments in "fake" mode.
// This sheet stands in for Razorpay's window and calls the fake-payment endpoint,
// which confirms the order exactly like a real captured payment.
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CreditCard, Loader2, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { formatRupees } from "@/lib/format";
import { cx } from "@/lib/cx";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";

export function TestPaymentSheet({ checkout, order, onClose, onPaid }) {
  const [method, setMethod] = useState("upi");
  const [step, setStep] = useState("form"); // form -> processing

  async function pay() {
    setStep("processing");
    try {
      await new Promise((resolve) => setTimeout(resolve, 1400)); // feels like a real bank
      const { order: paid } = await api(`/orders/${order.id}/fake-payment`, { method: "POST" });
      onPaid(paid);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setStep("form");
    }
  }

  return (
    <Modal open={Boolean(checkout)} onOpenChange={(open) => !open && step === "form" && onClose()} title="Test payment" description="Demo mode: this server has no Razorpay keys, so no money moves.">
      <div className="flex items-end justify-between rounded-md bg-ink p-4 text-white">
        <div>
          <div className="label text-white/50">Paying TicketRush</div>
          <div className="mt-1 text-sm">{order.ticket_type_name} x {order.quantity}</div>
        </div>
        <div className="poster text-4xl">{formatRupees(order.amount_paise)}</div>
      </div>

      <AnimatePresence mode="wait">
        {step === "processing" ? (
          <motion.div key="processing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="py-12 text-center">
            <Loader2 className="mx-auto size-10 animate-spin text-signal" />
            <p className="mt-4 font-semibold">Confirming with your bank</p>
            <p className="mt-1 text-sm text-muted">Don&apos;t close this window</p>
          </motion.div>
        ) : (
          <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <MethodTab icon={Smartphone} text="UPI" active={method === "upi"} onClick={() => setMethod("upi")} />
              <MethodTab icon={CreditCard} text="Card" active={method === "card"} onClick={() => setMethod("card")} />
            </div>
            <div className="mt-4">
              {method === "upi" ? (
                <Field label="UPI ID" hint="Test UPI ID, always succeeds">
                  <Input defaultValue="success@razorpay" />
                </Field>
              ) : (
                <div className="grid grid-cols-[1fr_6rem] gap-3">
                  <Field label="Card number"><Input defaultValue="4111 1111 1111 1111" className="font-mono" /></Field>
                  <Field label="CVV"><Input defaultValue="123" className="font-mono" /></Field>
                </div>
              )}
            </div>
            <Button variant="signal" size="lg" className="mt-6 w-full" onClick={pay}>
              Pay {formatRupees(order.amount_paise)}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </Modal>
  );
}

function MethodTab({ icon: Icon, text, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx("flex items-center justify-center gap-2 rounded-md border py-3 text-sm font-semibold transition", active ? "border-ink bg-ink text-white" : "border-line hover:border-ink")}
    >
      <Icon className="size-4" /> {text}
    </button>
  );
}

"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { cx } from "@/lib/cx";

// Accessible dialog (focus trap, Esc to close) that slides up into place.
export function Modal({ open, onOpenChange, title, description, children, className }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild>
              <motion.div
                className="fixed inset-0 z-50 bg-ink/50"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              />
            </Dialog.Overlay>
            <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center p-4">
              <Dialog.Content asChild>
                <motion.div
                  className={cx("pointer-events-auto relative w-full max-w-md rounded-lg border border-ink bg-card p-6 shadow-[6px_6px_0_0_#111]", className)}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 16 }}
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                >
                  <Dialog.Title className={cx("poster pr-8 text-3xl", !title && "sr-only")}>{title || "Dialog"}</Dialog.Title>
                  <Dialog.Description className={cx(description ? "mt-2 text-sm text-muted" : "sr-only")}>
                    {description || title}
                  </Dialog.Description>
                  <Dialog.Close className="absolute right-4 top-4 rounded p-1.5 text-muted hover:bg-ink/5 hover:text-ink">
                    <X className="size-4" />
                    <span className="sr-only">Close</span>
                  </Dialog.Close>
                  <div className={cx(title && "mt-5")}>{children}</div>
                </motion.div>
              </Dialog.Content>
            </div>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}

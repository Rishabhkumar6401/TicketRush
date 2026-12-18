"use client";
// A number shown like a station departure board: each digit sits on its own card
// and rolls to the new value when it changes.
import { AnimatePresence, motion } from "motion/react";
import { cx } from "@/lib/cx";

export function FlapNumber({ value, digits = 4, className, cellClassName }) {
  const text = String(Math.max(0, Math.round(value))).padStart(digits, "0");

  return (
    <span className={cx("inline-flex gap-[3px]", className)} aria-label={String(value)}>
      {text.split("").map((digit, i) => (
        <span
          key={i}
          className={cx(
            "relative inline-grid h-[1.35em] w-[0.9em] place-items-center overflow-hidden rounded-[3px] bg-ink font-mono font-semibold text-white",
            cellClassName,
          )}
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={digit}
              initial={{ y: "-100%" }}
              animate={{ y: "0%" }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="absolute"
            >
              {digit}
            </motion.span>
          </AnimatePresence>
          <span className="absolute inset-x-0 top-1/2 h-px bg-black/50" />
        </span>
      ))}
    </span>
  );
}

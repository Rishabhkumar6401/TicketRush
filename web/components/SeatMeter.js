"use client";
import { motion } from "motion/react";
import { cx } from "@/lib/cx";

// Seats as a row of blocks. Filled blocks are taken; orange when nearly gone.
export function SeatMeter({ taken, capacity, blocks = 24, className, dark }) {
  const share = capacity > 0 ? taken / capacity : 0;
  const filled = Math.round(share * blocks);
  const almostGone = share >= 0.85;

  return (
    <div className={cx("flex gap-[3px]", className)} aria-label={`${taken} of ${capacity} taken`}>
      {Array.from({ length: blocks }, (_, i) => (
        <motion.span
          key={i}
          className="h-2.5 flex-1 rounded-[2px]"
          initial={false}
          animate={{
            backgroundColor: i < filled ? (almostGone ? "#ff4f1f" : dark ? "#ffffff" : "#111111") : dark ? "#2c2c2f" : "#e4e1da",
          }}
          transition={{ duration: 0.4, delay: i * 0.015 }}
        />
      ))}
    </div>
  );
}

// "Only 3 left", "Selling fast", "Sold out" for a ticket type.
export function scarcityLabel(seatsLeft, capacity) {
  if (seatsLeft <= 0) return { text: "Sold out", tone: "plain" };
  if (seatsLeft <= Math.max(5, capacity * 0.1)) return { text: `Only ${seatsLeft} left`, tone: "stop" };
  if (seatsLeft <= capacity * 0.4) return { text: "Selling fast", tone: "warn" };
  return { text: `${seatsLeft} left`, tone: "go" };
}

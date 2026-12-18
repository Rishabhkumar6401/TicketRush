"use client";
// The hero's live ticket: seats-left counts down like a departure board,
// SOLD OUT is stamped across it, then the drop starts again.
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import { FlapNumber } from "../ui/FlapNumber";

const CAPACITY = 500;
const SAMPLE_CODE = "TR1.e57659d5-52b6-4a74-ab9d-ef6e9635c512.31592ead-05f9-465a-880e-0f74efd4466c.demo";

export function HeroTicket() {
  const [seatsLeft, setSeatsLeft] = useState(CAPACITY);
  const [fans, setFans] = useState(0);
  const soldOut = seatsLeft === 0;

  useEffect(() => {
    const timer = setTimeout(() => {
      if (soldOut) {
        setSeatsLeft(CAPACITY);
        setFans(0);
        return;
      }
      setSeatsLeft((left) => Math.max(0, left - (6 + Math.floor(Math.random() * 18))));
      setFans((count) => Math.min(20000, count + 400 + Math.floor(Math.random() * 500)));
    }, soldOut ? 2800 : 120);
    return () => clearTimeout(timer);
  }, [seatsLeft, soldOut]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 60, rotate: 6 }}
      animate={{ opacity: 1, y: 0, rotate: -2.5 }}
      transition={{ type: "spring", stiffness: 70, damping: 14, delay: 0.25 }}
      className="relative mx-auto w-full max-w-md self-center"
    >
      {/* a second ticket peeking out from behind */}
      <div className="absolute inset-0 translate-x-4 translate-y-4 rotate-3 rounded-lg border border-ink bg-signal" />

      <div className="relative overflow-hidden rounded-lg border border-ink bg-card shadow-[8px_8px_0_0_#111]">
        <div className="relative h-48 overflow-hidden border-b border-ink bg-ink">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/crowd-hands.webp" alt="" className="size-full object-cover object-[50%_35%] opacity-90" />
          <div className="absolute left-4 top-4 rounded-sm bg-signal px-2 py-1 font-mono text-[10px] font-semibold tracking-widest text-white">
            ADMIT ONE
          </div>
          <div className="poster absolute bottom-3 left-4 text-5xl text-white">Spring Fest 2027</div>
        </div>

        <div className="grid grid-cols-3 border-b border-dashed border-ink/40">
          <Cell label="Pass" value="Day" />
          <Cell label="Gate" value="2" border />
          <Cell label="Date" value="17 Jan" border />
        </div>

        <div className="flex items-center gap-5 p-5">
          <div className="flex-1">
            <div className="label text-muted">Seats left</div>
            <FlapNumber value={seatsLeft} digits={3} className="mt-2 text-4xl" />
            <div className="label mt-4 text-muted">
              Trying to book <span className="text-ink">{fans.toLocaleString("en-IN")}</span>
            </div>
          </div>
          <div className="rounded-md border border-ink p-2">
            <QRCodeSVG value={SAMPLE_CODE} size={92} bgColor="#ffffff" fgColor="#111111" level="M" />
          </div>
        </div>

        <AnimatePresence>
          {soldOut && (
            <motion.div
              className="absolute inset-0 grid place-items-center bg-card/40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.div
                initial={{ scale: 2.2, rotate: -20, opacity: 0 }}
                animate={{ scale: 1, rotate: -12, opacity: 1 }}
                transition={{ type: "spring", stiffness: 500, damping: 18 }}
                className="rounded-md border-[5px] border-signal px-5 py-2 text-center text-signal"
              >
                <div className="poster text-6xl">Sold out</div>
                <div className="label mt-1 text-center">500 sold, 0 oversold</div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <p className="label mt-6 text-center text-faint">Animation. Real numbers in the load test below.</p>
    </motion.div>
  );
}

function Cell({ label, value, border }) {
  return (
    <div className={border ? "border-l border-dashed border-ink/40 px-4 py-3" : "px-4 py-3"}>
      <div className="label text-muted">{label}</div>
      <div className="poster mt-1 text-3xl">{value}</div>
    </div>
  );
}

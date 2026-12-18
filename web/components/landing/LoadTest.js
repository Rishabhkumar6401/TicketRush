"use client";
import { motion } from "motion/react";
import { Reveal } from "../ui/Reveal";

// Real k6 results (README, loadtest/): 5,000 buyers start together on 500 seats.
const RESULTS = [
  { name: "Naive read, check, write", booked: 5000, oversold: 4500, p95: 879 },
  { name: "Row lock, SELECT FOR UPDATE", booked: 500, oversold: 0, p95: 863 },
  { name: "Atomic conditional UPDATE", booked: 500, oversold: 0, p95: 813, used: true },
  { name: "Redis lock", booked: 500, oversold: 0, p95: 2398, note: "116 buyers gave up waiting" },
];

export function LoadTest() {
  return (
    <section id="load-test" className="scroll-mt-16 border-b border-ink bg-card">
      <div className="mx-auto grid max-w-7xl gap-14 px-4 py-24 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:py-32">
        <Reveal>
          <p className="label text-signal-dark">Load test</p>
          <h2 className="poster mt-4 text-6xl sm:text-7xl">We tried to break it first</h2>
          <p className="mt-6 text-lg text-ink-soft">
            k6 sent 5,000 virtual buyers at 500 seats at the same instant, once for each way of taking a seat.
            The naive version sold 5,000 tickets for 500 seats. The version TicketRush uses sold exactly 500 and
            had the lowest p95.
          </p>
          <div className="mt-8 rounded-md bg-ink p-4 font-mono text-sm text-white">
            <span className="text-white/40">$</span> cd loadtest && ./run.sh 5000 500
          </div>
          <p className="mt-3 text-sm text-muted">Anyone can run it again on their own machine.</p>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="overflow-hidden rounded-lg border border-ink">
            <div className="label flex justify-between border-b border-ink bg-paper px-5 py-3 text-muted">
              <span>k6 report</span>
              <span>5,000 buyers, 500 seats</span>
            </div>
            <div className="divide-y divide-line">
              {RESULTS.map((result, i) => (
                <div key={result.name} className={result.used ? "bg-go/5 px-5 py-5" : "px-5 py-5"}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-semibold">{result.name}</span>
                    {result.used && <span className="label rounded-sm bg-go px-2 py-0.5 text-white">Used in TicketRush</span>}
                    {result.note && <span className="text-xs text-muted">{result.note}</span>}
                  </div>
                  <ResultBar label="Oversold" value={result.oversold} max={4500} text={result.oversold.toLocaleString("en-IN")} danger={result.oversold > 0} delay={i * 0.1} />
                  <ResultBar label="p95" value={result.p95} max={2500} text={`${result.p95} ms`} delay={i * 0.1 + 0.05} />
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function ResultBar({ label, value, max, text, danger, delay }) {
  return (
    <div className="mt-3 grid grid-cols-[4.5rem_1fr_5rem] items-center gap-3 font-mono text-xs">
      <span className="text-muted">{label}</span>
      <div className="h-3 bg-paper">
        <motion.div
          className={danger ? "h-full bg-signal" : "h-full bg-ink"}
          initial={{ width: 0 }}
          whileInView={{ width: `${value === 0 ? 0.6 : (value / max) * 100}%` }}
          viewport={{ once: true }}
          transition={{ duration: 1, delay, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>
      <span className="text-right font-semibold tabular-nums">{text}</span>
    </div>
  );
}

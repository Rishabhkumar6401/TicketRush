"use client";
// "How it works": one pass drop told in seven steps. On wide screens the scene panel
// stays pinned while the steps scroll past; the step in the middle of the screen is shown.
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { cx } from "@/lib/cx";
import { AtomicScene, CrowdScene, GateScene, HoldScene, PaymentScene, RefundScene, TicketScene } from "./scenes";

const STEPS = [
  {
    time: "18:59:30",
    title: "The crowd arrives early",
    text: "Twenty thousand students open the event page before sales start. Pages come from a Redis cache, and seats left is cached for only 2 seconds, so Postgres answers about once every 2 seconds instead of thousands of times.",
    tech: "Redis cache, 60 s pages, 2 s seats left",
    Scene: CrowdScene,
  },
  {
    time: "19:00:00",
    title: "Sales open, everyone clicks Book",
    text: "Each click runs one UPDATE that takes the seats only if they are still free. There is no read-then-write gap for two buyers to slip through, and a CHECK constraint backs it up.",
    tech: "Atomic conditional UPDATE, tested against row locks and Redis locks",
    Scene: AtomicScene,
  },
  {
    time: "19:00:01",
    title: "Held for ten minutes",
    text: "Booking gives a hold, not a ticket. The buyer has ten minutes to pay. A background job hands unpaid seats back every 30 seconds, and the next fan in line can grab them.",
    tech: "Expiry job with FOR UPDATE SKIP LOCKED, 10 tickets per buyer limit",
    Scene: HoldScene,
  },
  {
    time: "19:01:12",
    title: "Paid exactly once",
    text: "The buyer pays with UPI. The browser and Razorpay's webhook both report it, each verified with HMAC. The order row is locked, so the second report finds it already paid. A double click replays the first answer.",
    tech: "HMAC signatures, row lock, webhook dedupe, Idempotency-Key",
    Scene: PaymentScene,
  },
  {
    time: "19:01:13",
    title: "A ticket nobody can copy",
    text: "Every seat becomes its own ticket with a QR code signed by the server. A worker emails it from a queue with retries, while the buyer already sees it in the app.",
    tech: "Ed25519 signatures, BullMQ email queue, retries with backoff",
    Scene: TicketScene,
  },
  {
    time: "Fest day, 09:41",
    title: "Checked at the gate",
    text: "The gate phone carries only the public key, so it can check tickets with no signal. An edited screenshot fails because one changed character breaks the signature.",
    tech: "Public-key verification, works offline",
    Scene: GateScene,
  },
  {
    time: "If it rains",
    title: "Cancel, and everyone is refunded",
    text: "One click cancels the event. Holds end, tickets are voided, and a refund job is queued for every order. When Razorpay times out, the job retries with growing waits.",
    tech: "One transaction, refund queue, repair job for lost jobs",
    Scene: RefundScene,
  },
];

export function Walkthrough() {
  const [active, setActive] = useState(0);
  const ActiveScene = STEPS[active].Scene;

  return (
    <section id="how-it-works" className="scroll-mt-16 bg-stage text-white">
      <div className="mx-auto max-w-7xl px-4 pt-24 sm:px-6 lg:pt-32">
        <div className="grid gap-6 lg:grid-cols-[1fr_1fr] lg:items-end">
          <div>
            <p className="label text-signal">How it works</p>
            <h2 className="poster mt-4 text-6xl sm:text-7xl lg:text-8xl">One pass drop, second by second</h2>
          </div>
          <p className="max-w-lg text-lg text-white/65 lg:justify-self-end">
            Follow Spring Fest&apos;s 500 passes from the moment sales open to the gate. Each scene shows the real
            mechanism this app runs; only the numbers are illustrations.
          </p>
        </div>

        <div className="mt-16 grid gap-10 pb-24 lg:mt-20 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:pb-32">
          <ol className="relative">
            <span className="absolute bottom-0 left-[7px] top-2 hidden w-px bg-stage-line lg:block" />
            {STEPS.map((step, i) => (
              <Step key={step.title} step={step} index={i} active={i === active} onActive={() => setActive(i)} />
            ))}
          </ol>

          <div className="hidden lg:block">
            <div className="sticky top-24">
              <div className="mb-3 flex items-center justify-between">
                <span className="label text-white/45">Scene {active + 1} of {STEPS.length}</span>
                <span className="label flex items-center gap-2 text-signal">
                  <span className="size-1.5 animate-pulse rounded-full bg-signal" /> {STEPS[active].time}
                </span>
              </div>
              <div className="h-[540px] rounded-lg border border-stage-line bg-stage p-5">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={active}
                    className="h-full"
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <ActiveScene />
                  </motion.div>
                </AnimatePresence>
              </div>
              <div className="mt-4 flex gap-1.5">
                {STEPS.map((step, i) => (
                  <span key={step.title} className={cx("h-1 flex-1 rounded-full transition-colors duration-300", i <= active ? "bg-signal" : "bg-stage-line")} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Step({ step, index, active, onActive }) {
  const ref = useRef(null);
  // "Active" = this step crosses the middle band of the screen.
  const inMiddle = useInView(ref, { margin: "-45% 0px -45% 0px" });
  const onScreen = useInView(ref, { margin: "-20% 0px -20% 0px" });

  useEffect(() => {
    if (inMiddle) onActive();
  }, [inMiddle, onActive]);

  const { Scene } = step;

  return (
    <li ref={ref} className="relative lg:flex lg:min-h-[70vh] lg:items-center lg:pl-12">
      <span
        className={cx(
          "absolute left-0 top-1/2 hidden size-[15px] -translate-y-1/2 rounded-full border-2 transition-colors duration-300 lg:block",
          active ? "border-signal bg-signal" : "border-stage-line bg-stage",
        )}
      />
      <div className={cx("py-8 transition-opacity duration-500 lg:py-0", active ? "lg:opacity-100" : "lg:opacity-35")}>
        <div className="label text-signal">{String(index + 1).padStart(2, "0")} <span className="text-white/40">at</span> {step.time}</div>
        <h3 className="poster mt-3 text-5xl sm:text-6xl">{step.title}</h3>
        <p className="mt-4 max-w-md text-white/70">{step.text}</p>
        <p className="label mt-5 inline-block border-l-2 border-signal pl-3 text-white/50">{step.tech}</p>

        {/* Small screens: the scene sits under its step instead of being pinned. */}
        <div className="mt-8 h-[520px] rounded-lg border border-stage-line p-4 lg:hidden">
          {onScreen && <Scene />}
        </div>
      </div>
    </li>
  );
}

"use client";
// The animated scenes of the "how it works" walkthrough. Each one loops on its own
// and shows one real mechanism of TicketRush. The numbers are illustrations.
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import { Check, Database, Mail, Monitor, Server, Smartphone, X, Zap } from "lucide-react";
import { FlapNumber } from "../ui/FlapNumber";
import { SeatMeter } from "../SeatMeter";
import { cx } from "@/lib/cx";

// Calls fn every ms milliseconds while the scene is on screen.
function useTick(fn, ms) {
  const saved = useRef(fn);
  saved.current = fn;
  useEffect(() => {
    const timer = setInterval(() => saved.current(), ms);
    return () => clearInterval(timer);
  }, [ms]);
}

// 0, 1, 2, ..., count-1, 0, 1, ... one step every ms.
function usePhase(count, ms) {
  const [phase, setPhase] = useState(0);
  useTick(() => setPhase((p) => (p + 1) % count), ms);
  return phase;
}

function Panel({ title, children, className }) {
  return (
    <div className={cx("rounded-md border border-stage-line bg-stage-2 p-4", className)}>
      {title && <div className="label mb-3 text-white/45">{title}</div>}
      {children}
    </div>
  );
}

// ---- 1. The crowd arrives: pages from cache --------------------------------

export function CrowdScene() {
  const [views, setViews] = useState(0);
  const [dbReads, setDbReads] = useState(0);
  const [pulse, setPulse] = useState(0);

  useTick(() => {
    setViews((v) => (v >= 20000 ? 0 : v + 700 + Math.floor(Math.random() * 600)));
    setPulse((p) => p + 1);
  }, 120);
  useTick(() => setDbReads((r) => r + 1), 2000);

  const lit = Math.round((views / 20000) * 216);

  return (
    <div className="grid h-full grid-rows-[auto_1fr_auto] gap-4">
      <div className="grid grid-cols-2 gap-3">
        <Panel title="Event page views">
          <FlapNumber value={views} digits={5} className="text-3xl" cellClassName="bg-white !text-ink" />
        </Panel>
        <Panel title="Postgres reads">
          <FlapNumber value={dbReads} digits={5} className="text-3xl" cellClassName="bg-signal" />
        </Panel>
      </div>

      <Panel title="Fans on the page" className="flex flex-col">
        <div className="grid flex-1 content-center gap-[5px]" style={{ gridTemplateColumns: "repeat(24, minmax(0, 1fr))" }}>
          {Array.from({ length: 216 }, (_, i) => (
            <span key={i} className={cx("aspect-square rounded-full transition-colors duration-300", i < lit ? "bg-white" : "bg-white/10")} />
          ))}
        </div>
      </Panel>

      <div className="flex items-center justify-between gap-2 text-xs text-white/70">
        <Node icon={Monitor} text="Browsers" />
        <Wire active fast pulse={pulse} />
        <Node icon={Zap} text="Redis cache" highlight />
        <Wire active={dbReads % 2 === 0} pulse={dbReads} />
        <Node icon={Database} text="Postgres" />
      </div>
    </div>
  );
}

function Node({ icon: Icon, text, highlight }) {
  return (
    <div className={cx("flex items-center gap-2 rounded-md border px-3 py-2", highlight ? "border-signal text-white" : "border-stage-line")}>
      <Icon className={cx("size-4", highlight && "text-signal")} /> {text}
    </div>
  );
}

function Wire({ pulse, fast }) {
  return (
    <div className="relative h-px flex-1 bg-white/20">
      <motion.span
        key={pulse}
        className="absolute -top-[3px] size-[7px] rounded-full bg-signal"
        initial={{ left: "0%", opacity: 1 }}
        animate={{ left: "100%", opacity: 0.2 }}
        transition={{ duration: fast ? 0.35 : 1.2, ease: "linear" }}
      />
    </div>
  );
}

// ---- 2. Sales open: one atomic UPDATE per click ----------------------------

const CAPACITY = 500;

export function AtomicScene() {
  const [reserved, setReserved] = useState(0);
  const [rows, setRows] = useState([]);
  const [rejectedAfter, setRejectedAfter] = useState(0);
  const nextBuyer = useRef(18204);

  useTick(() => {
    if (rejectedAfter > 14) {
      setReserved(0);
      setRows([]);
      setRejectedAfter(0);
      return;
    }
    const seats = 1 + Math.floor(Math.random() * 3);
    const buyer = nextBuyer.current++;
    const fits = reserved + seats <= CAPACITY;
    if (fits) setReserved((r) => r + seats);
    else setRejectedAfter((n) => n + 1);
    setRows((list) => [{ id: buyer, seats, booked: fits }, ...list].slice(0, 7));
  }, reserved < CAPACITY - 40 ? 90 : 180);

  return (
    <div className="grid h-full grid-rows-[auto_auto_1fr] gap-4">
      <Panel title="What every click runs">
        <pre className="font-mono text-[13px] leading-relaxed text-white/80">
{`UPDATE ticket_types
SET    reserved = reserved + $2
WHERE  id = $1
`}<span className="rounded-sm bg-signal/20 text-signal">{"  AND  reserved + $2 <= capacity;"}</span>
        </pre>
      </Panel>

      <div className="grid grid-cols-2 gap-3">
        <Panel title="Seats taken">
          <div className="flex items-end gap-2">
            <FlapNumber value={reserved} digits={3} className="text-3xl" cellClassName="bg-white !text-ink" />
            <span className="font-mono text-white/50">/ 500</span>
          </div>
          <SeatMeter taken={reserved} capacity={CAPACITY} dark className="mt-3" />
        </Panel>
        <Panel title="Oversold">
          <FlapNumber value={0} digits={3} className="text-3xl" cellClassName="bg-go" />
          <p className="mt-3 text-xs text-white/50">The WHERE clause and a CHECK constraint both guard it.</p>
        </Panel>
      </div>

      <Panel title="Requests" className="overflow-hidden">
        <ul className="space-y-1.5 font-mono text-[13px]">
          {rows.map((row) => (
            <motion.li
              key={row.id}
              initial={{ opacity: 0, backgroundColor: "rgba(255,255,255,0.08)" }}
              animate={{ opacity: 1, backgroundColor: "rgba(255,255,255,0)" }}
              transition={{ duration: 0.5 }}
              className="flex items-center justify-between rounded-sm px-1"
            >
                <span className="text-white/60">buyer #{row.id.toLocaleString("en-IN")}</span>
                <span className="text-white/60">{row.seats} {row.seats === 1 ? "seat" : "seats"}</span>
                <span className={cx("w-24 text-right font-semibold", row.booked ? "text-go" : "text-stop")}>
                  {row.booked ? "BOOKED" : "SOLD OUT"}
                </span>
            </motion.li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

// ---- 3. Held for ten minutes ------------------------------------------------

const HOLD_SECONDS = 600;

function makeHold(id) {
  return { id, seats: 1 + Math.floor(Math.random() * 3), left: 60 + Math.floor(Math.random() * 540) };
}

export function HoldScene() {
  const [myLeft, setMyLeft] = useState(HOLD_SECONDS);
  const [holds, setHolds] = useState(() => [1, 2, 3, 4].map(makeHold));
  const [returned, setReturned] = useState(0);
  const nextId = useRef(5);

  useTick(() => {
    setMyLeft((s) => (s <= 0 ? HOLD_SECONDS : s - 4));

    let seatsBack = 0;
    const next = holds.map((hold) => {
      if (hold.left <= -40) return makeHold(nextId.current++); // gone for a while: a new hold takes its place
      if (hold.left > 0 && hold.left - 9 <= 0) seatsBack += hold.seats;
      return { ...hold, left: hold.left - 9 };
    });
    setHolds(next);
    if (seatsBack > 0) setReturned((r) => r + seatsBack);
  }, 100);

  const minutes = String(Math.floor(Math.max(0, myLeft) / 60)).padStart(2, "0");
  const seconds = String(Math.max(0, myLeft) % 60).padStart(2, "0");
  const ring = 2 * Math.PI * 52;

  return (
    <div className="grid h-full grid-cols-[1fr_1.1fr] gap-4">
      <div className="flex flex-col items-center justify-center rounded-[2rem] border-[6px] border-stage-line bg-card p-5 text-ink">
        <div className="label text-muted">Your seats are held</div>
        <svg viewBox="0 0 120 120" className="mt-3 size-36 -rotate-90">
          <circle cx="60" cy="60" r="52" fill="none" stroke="#e4e1da" strokeWidth="8" />
          <circle
            cx="60" cy="60" r="52" fill="none" stroke="#ff4f1f" strokeWidth="8" strokeLinecap="round"
            strokeDasharray={ring} strokeDashoffset={ring * (1 - myLeft / HOLD_SECONDS)}
            className="transition-[stroke-dashoffset] duration-100"
          />
        </svg>
        <div className="poster -mt-[5.6rem] mb-12 text-5xl tabular-nums">{minutes}:{seconds}</div>
        <div className="w-full border-t border-dashed border-ink/30 pt-3 text-sm">
          <div className="flex justify-between"><span>General pass x 2</span><span className="font-semibold">₹398</span></div>
        </div>
        <div className="mt-4 w-full rounded-md bg-ink py-2.5 text-center text-sm font-semibold text-white">Pay ₹398</div>
      </div>

      <div className="flex flex-col gap-3">
        <Panel title="Expiry job, every 30 seconds" className="flex-1">
          <ul className="space-y-2.5 font-mono text-[13px]">
            {holds.map((hold) => {
              const expired = hold.left <= 0;
              return (
                <li key={hold.id} className="flex items-center justify-between">
                  <span className={cx(expired ? "text-white/35 line-through" : "text-white/75")}>hold #{hold.id} ({hold.seats})</span>
                  {expired ? (
                    <motion.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="rounded-sm bg-go/20 px-1.5 text-go">
                      +{hold.seats} back on sale
                    </motion.span>
                  ) : (
                    <span className="text-white/50 tabular-nums">{Math.floor(hold.left / 60)}m {String(hold.left % 60).padStart(2, "0")}s</span>
                  )}
                </li>
              );
            })}
          </ul>
        </Panel>
        <Panel title="Seats returned to the pool">
          <FlapNumber value={returned} digits={3} className="text-3xl" cellClassName="bg-go" />
          <p className="mt-3 text-xs text-white/50">FOR UPDATE SKIP LOCKED: two servers never grab the same rows.</p>
        </Panel>
      </div>
    </div>
  );
}

// ---- 4. Paid exactly once ---------------------------------------------------

const PAYMENT_STEPS = [
  { from: "browser", result: "PAID", tone: "go", note: "Signature valid. Order row locked, marked paid, tickets issued." },
  { from: "webhook", result: "ALREADY HANDLED", tone: "plain", note: "Webhook verified. Same order, already paid: nothing changes." },
  { from: "retry", result: "REPLAYED", tone: "plain", note: "Double click on Book: same Idempotency-Key, first answer returned." },
];

export function PaymentScene() {
  const phase = usePhase(PAYMENT_STEPS.length, 2200);
  const step = PAYMENT_STEPS[phase];

  return (
    <div className="grid h-full grid-rows-[1fr_auto] gap-4">
      <div className="relative grid grid-cols-[1fr_1.3fr_1fr] items-center gap-3">
        <Source icon={Smartphone} title="Browser" text="checkout signature" active={step.from === "browser" || step.from === "retry"} />
        <div className="relative z-10 rounded-md border border-white bg-stage p-4 text-center">
          <div className="label text-white/45">confirmPayment()</div>
          <div className="mt-2 font-mono text-xs text-white/60">SELECT ... FOR UPDATE</div>
          <AnimatePresence mode="wait">
            <motion.div
              key={phase}
              initial={{ scale: 1.6, opacity: 0, rotate: -8 }}
              animate={{ scale: 1, opacity: 1, rotate: -3 }}
              exit={{ opacity: 0 }}
              transition={{ type: "spring", stiffness: 400, damping: 20, delay: 0.55 }}
              className={cx(
                "poster mx-auto mt-4 inline-block rounded-sm border-[3px] px-3 py-1 text-2xl",
                step.tone === "go" ? "border-go text-go" : "border-white/60 text-white/80",
              )}
            >
              {step.result}
            </motion.div>
          </AnimatePresence>
        </div>
        <Source icon={Server} title="Razorpay" text="webhook, HMAC signed" active={step.from === "webhook"} />

        <motion.span
          key={`packet-${phase}`}
          className="absolute top-1/2 z-20 size-3 -translate-y-1/2 rounded-full bg-signal shadow-[0_0_0_4px_rgba(255,79,31,0.25)]"
          initial={{ left: step.from === "webhook" ? "88%" : "12%", opacity: 1 }}
          animate={{ left: "50%", opacity: [1, 1, 0] }}
          transition={{ duration: 0.6, ease: "easeIn" }}
        />
      </div>

      <div className="grid grid-cols-[1.4fr_1fr] gap-3">
        <Panel title="What happened">
          <AnimatePresence mode="wait">
            <motion.p key={phase} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-sm text-white/80">
              {step.note}
            </motion.p>
          </AnimatePresence>
        </Panel>
        <Panel title="Buyer charged">
          <div className="flex items-end gap-2">
            <span className="poster text-5xl text-white">1</span>
            <span className="mb-1 text-sm text-white/50">time, ₹398</span>
          </div>
        </Panel>
      </div>
    </div>
  );
}

function Source({ icon: Icon, title, text, active }) {
  return (
    <div className={cx("rounded-md border p-4 text-center transition-colors duration-300", active ? "border-signal bg-signal/10" : "border-stage-line")}>
      <Icon className={cx("mx-auto size-6", active ? "text-signal" : "text-white/50")} />
      <div className="mt-2 font-semibold text-white">{title}</div>
      <div className="text-xs text-white/50">{text}</div>
    </div>
  );
}

// ---- 5. A ticket nobody can copy -------------------------------------------

const CODE = "TR1.e57659d5-52b6-4a74.31592ead-05f9.MEUCIQDx3kq9V2tT8bZ0y1sXq";

export function TicketScene() {
  const loop = usePhase(2, 7000); // remount the scene every 7 s so it replays
  return <TicketSceneRun key={loop} />;
}

function TicketSceneRun() {
  const [typed, setTyped] = useState(0);
  useTick(() => setTyped((n) => Math.min(CODE.length, n + 2)), 45);

  return (
    <div className="relative flex h-full flex-col justify-center gap-5">
      <motion.div
        initial={{ y: -30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 2.4, type: "spring", stiffness: 260, damping: 22 }}
        className="flex items-center gap-3 self-end rounded-md border border-stage-line bg-stage-2 px-4 py-3 text-sm text-white"
      >
        <Mail className="size-5 text-signal" />
        <div>
          <div className="font-semibold">Your tickets for Spring Fest 2027</div>
          <div className="text-xs text-white/50">emails queue, attempt 1 of 5, sent</div>
        </div>
      </motion.div>

      <div className="relative flex overflow-hidden rounded-lg border border-white bg-card text-ink">
        <div className="flex-1 p-5">
          <div className="label text-signal-dark">Sun 17 Jan 2027, 10:00 am</div>
          <div className="poster mt-2 text-4xl">Spring Fest 2027</div>
          <div className="mt-1 text-sm text-muted">General pass, ticket 1 of 2</div>
          <div className="mt-5 min-h-[3.2rem] break-all font-mono text-[11px] leading-relaxed text-ink-soft">
            {CODE.slice(0, typed)}
            <span className="animate-blink">▌</span>
          </div>
        </div>
        <div className="relative border-l border-dashed border-ink/40 p-5">
          <motion.div initial={{ clipPath: "inset(0 0 100% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} transition={{ duration: 1.4, ease: "easeInOut" }}>
            <QRCodeSVG value={CODE} size={120} level="M" />
          </motion.div>
        </div>
        <motion.div
          initial={{ scale: 2, opacity: 0, rotate: 0 }}
          animate={{ scale: 1, opacity: 1, rotate: -10 }}
          transition={{ delay: 1.6, type: "spring", stiffness: 500, damping: 18 }}
          className="absolute bottom-4 right-40 rounded-sm border-[3px] border-go px-2 py-0.5 text-go"
        >
          <span className="poster text-2xl">Signed Ed25519</span>
        </motion.div>
      </div>

      <p className="text-sm text-white/60">
        One ticket per seat, created in the same transaction that marks the order paid. Change one character of the
        code and the signature no longer matches.
      </p>
    </div>
  );
}

// ---- 6. At the gate ----------------------------------------------------------

export function GateScene() {
  const phase = usePhase(2, 3000);
  const valid = phase === 0;

  return (
    <div className="grid h-full grid-cols-[0.9fr_1.1fr] items-center gap-6">
      <div className="relative mx-auto aspect-[9/17] w-full max-w-[230px] overflow-hidden rounded-[2rem] border-[6px] border-stage-line bg-black">
        <div className="absolute inset-0 grid place-items-center">
          <div className="relative rounded-md bg-white p-3">
            <QRCodeSVG value={valid ? CODE : CODE.replace("x3kq", "x3kQ")} size={120} level="M" />
            {["left-0 top-0 border-l-4 border-t-4", "right-0 top-0 border-r-4 border-t-4", "bottom-0 left-0 border-b-4 border-l-4", "bottom-0 right-0 border-b-4 border-r-4"].map((corner) => (
              <span key={corner} className={cx("absolute size-6 border-signal", corner)} />
            ))}
            <motion.span
              key={phase}
              className="absolute inset-x-1 h-0.5 bg-signal shadow-[0_0_12px_2px_rgba(255,79,31,0.7)]"
              initial={{ top: "6%" }}
              animate={{ top: ["6%", "92%", "6%"] }}
              transition={{ duration: 1.1, ease: "easeInOut" }}
            />
          </div>
        </div>
        <AnimatePresence mode="wait">
          <motion.div
            key={phase}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ delay: 1.1, type: "spring", stiffness: 300, damping: 28 }}
            className={cx("absolute inset-x-0 bottom-0 p-4 text-center text-white", valid ? "bg-go" : "bg-stop")}
          >
            {valid ? <Check className="mx-auto size-7" /> : <X className="mx-auto size-7" />}
            <div className="poster mt-1 text-3xl">{valid ? "Admit one" : "Rejected"}</div>
            <div className="text-xs opacity-80">{valid ? "Signature valid, General pass" : "Signature does not match"}</div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="space-y-3">
        <Panel title="The phone at the gate holds">
          <p className="font-mono text-xs leading-relaxed text-white/70">
            -----BEGIN PUBLIC KEY-----<br />MCowBQYDK2VwAyEA3dQ...<br />-----END PUBLIC KEY-----
          </p>
          <p className="mt-3 text-xs text-white/50">Only the public key. It can check tickets, never make them.</p>
        </Panel>
        <Panel title={valid ? "Scanned: the real ticket" : "Scanned: an edited screenshot"}>
          <p className="break-all font-mono text-xs text-white/70">
            ...MEUCIQD{valid ? "x3kq" : <span className="rounded-sm bg-stop px-0.5 text-white">x3kQ</span>}9V2tT8bZ0y1sXq
          </p>
        </Panel>
        <div className="label rounded-sm border border-dashed border-white/30 px-3 py-2 text-white/60">
          Signing, checking and the public key endpoint are built. The gate scanner app ships next.
        </div>
      </div>
    </div>
  );
}

// ---- 7. Cancel and refund everyone ------------------------------------------

const ORDERS_TO_REFUND = 212;

export function RefundScene() {
  const [refunded, setRefunded] = useState(0);
  const [log, setLog] = useState([]);
  const [pause, setPause] = useState(0);
  const counter = useRef(0);

  useTick(() => {
    if (refunded >= ORDERS_TO_REFUND) {
      if (pause > 18) {
        setRefunded(0);
        setLog([]);
        setPause(0);
      } else {
        setPause((p) => p + 1);
      }
      return;
    }
    counter.current++;
    const id = Math.random().toString(16).slice(2, 6);
    const timeout = counter.current % 9 === 4;
    setLog((rows) => [{ key: counter.current, id, timeout }, ...rows].slice(0, 6));
    if (!timeout) setRefunded((r) => Math.min(ORDERS_TO_REFUND, r + 3 + Math.floor(Math.random() * 4)));
  }, 140);

  const done = refunded >= ORDERS_TO_REFUND;

  return (
    <div className="grid h-full grid-rows-[auto_auto_1fr] gap-4">
      <div className="flex items-center justify-between rounded-md border border-stage-line bg-stage-2 p-4">
        <div>
          <div className="label text-white/45">Night Concert</div>
          <div className="mt-1 font-semibold text-white">Organizer pressed Cancel event</div>
        </div>
        <span className="poster rounded-sm border-[3px] border-stop px-2 py-0.5 text-2xl text-stop">Cancelled</span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Panel title="Orders refunded">
          <div className="flex items-end gap-2">
            <FlapNumber value={refunded} digits={3} className="text-3xl" cellClassName={done ? "bg-go" : "bg-white !text-ink"} />
            <span className="font-mono text-white/50">/ {ORDERS_TO_REFUND}</span>
          </div>
          <SeatMeter taken={refunded} capacity={ORDERS_TO_REFUND} dark className="mt-3" />
        </Panel>
        <Panel title="In the same transaction">
          <ul className="space-y-1 text-xs text-white/70">
            <li>Event marked cancelled</li>
            <li>Open holds ended</li>
            <li>Every ticket voided</li>
            <li>One refund job per order queued</li>
          </ul>
        </Panel>
      </div>

      <Panel title="refunds queue" className="overflow-hidden">
        <ul className="space-y-1.5 font-mono text-[13px]">
          {log.map((row) => (
            <motion.li key={row.key} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} className="flex justify-between">
              <span className="text-white/60">refund order {row.id}</span>
              {row.timeout ? (
                <span className="text-warn">Razorpay timeout, retry in 20 s</span>
              ) : (
                <span className="text-go">refunded, email queued</span>
              )}
            </motion.li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

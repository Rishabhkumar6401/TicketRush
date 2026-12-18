"use client";
import { motion } from "motion/react";
import { ArrowDown } from "lucide-react";
import { Button } from "../ui/Button";
import { HeroTicket } from "./HeroTicket";

const rise = (delay) => ({
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.8, delay, ease: [0.16, 1, 0.3, 1] },
});

const FACTS = [
  ["0", "oversold in our k6 test"],
  ["5,000", "buyers on 500 seats"],
  ["813 ms", "p95 to book a seat"],
];

export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-ink">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[1.25fr_1fr] lg:gap-8 lg:pb-24 lg:pt-16">
        <div>
          <motion.p {...rise(0)} className="label text-muted">
            Open-source ticketing for fests, concerts and hackathons
          </motion.p>

          <motion.h1 {...rise(0.06)} className="poster mt-5 text-[4.4rem] sm:text-[6.5rem] lg:text-[7.6rem]">
            500 passes.
            <br />
            20,000 students.
            <br />
            <span className="text-signal">One minute.</span>
          </motion.h1>

          <motion.p {...rise(0.14)} className="mt-7 max-w-xl text-lg leading-relaxed text-ink-soft">
            TicketRush is built for the minute sales open. Seats are taken with one atomic update, every payment
            is confirmed exactly once, and each ticket carries a signature the gate can check without a network.
          </motion.p>

          <motion.div {...rise(0.22)} className="mt-9 flex flex-wrap gap-3">
            <Button href="#how-it-works" size="lg">
              Watch a drop happen <ArrowDown className="size-4" />
            </Button>
            <Button href="/o/demo-fest" size="lg" variant="outline">
              Book a demo ticket
            </Button>
          </motion.div>

          <motion.dl {...rise(0.3)} className="mt-12 grid max-w-xl grid-cols-3 border-y border-ink">
            {FACTS.map(([value, text], i) => (
              <div key={text} className={i > 0 ? "border-l border-ink py-4 pl-4" : "py-4 pr-4"}>
                <dt className="poster text-4xl">{value}</dt>
                <dd className="mt-1 text-xs leading-snug text-muted">{text}</dd>
              </div>
            ))}
          </motion.dl>
        </div>

        <HeroTicket />
      </div>
    </section>
  );
}

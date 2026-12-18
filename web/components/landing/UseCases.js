import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Reveal } from "../ui/Reveal";

const CASES = [
  {
    href: "/o/demo-fest/spring-fest",
    image: "/images/crowd-hands.webp",
    kind: "College fest",
    title: "The pass drop",
    numbers: "500 passes, 20,000 students",
    points: ["Ten tickets per buyer, so one account can't hoard", "Ten-minute holds that return unpaid seats", "Staff and gate scanners get their own roles"],
    big: true,
  },
  {
    href: "/o/demo-fest/night-concert",
    image: "/images/lasers.webp",
    kind: "Concert",
    title: "Tiers that open on time",
    numbers: "Seated now, fan pit on Friday",
    points: ["Sales windows per ticket type", "Live seats left on the event page"],
  },
  {
    href: "/o/demo-fest/code-rush",
    image: "/images/auditorium.webp",
    kind: "Hackathon",
    title: "Free, but capped",
    numbers: "120 hacker seats, no payment",
    points: ["Free tickets issued instantly", "The same seat limits as paid ones"],
  },
];

export function UseCases() {
  const [main, ...rest] = CASES;
  return (
    <section id="use-cases" className="scroll-mt-16 border-b border-ink">
      <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:py-32">
        <Reveal className="grid gap-6 lg:grid-cols-[1fr_1fr] lg:items-end">
          <div>
            <p className="label text-signal-dark">Use cases</p>
            <h2 className="poster mt-4 text-6xl sm:text-7xl">Built for nights like these</h2>
          </div>
          <p className="max-w-md text-lg text-ink-soft lg:justify-self-end">
            Each of these is a real event in the demo. Open one and book a ticket with a test payment.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-5 lg:grid-cols-[1.25fr_1fr]">
          <Reveal><CaseCard item={main} /></Reveal>
          <div className="grid gap-5">
            {rest.map((item, i) => (
              <Reveal key={item.title} delay={0.08 * (i + 1)}><CaseCard item={item} /></Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function CaseCard({ item }) {
  return (
    <Link
      href={item.href}
      className="group relative flex h-full min-h-[18rem] flex-col justify-end overflow-hidden rounded-lg border border-ink bg-ink text-white"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={item.image} alt="" loading="lazy" className="absolute inset-0 size-full object-cover opacity-70 transition duration-700 group-hover:scale-[1.04] group-hover:opacity-80" />
      <div className="absolute inset-x-0 bottom-0 h-3/4 bg-[linear-gradient(to_top,#111_15%,transparent)]" />
      <span className="absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-white text-ink transition group-hover:bg-signal group-hover:text-white">
        <ArrowUpRight className="size-5" />
      </span>
      <div className={item.big ? "relative p-7 lg:p-9" : "relative p-6"}>
        <span className="label rounded-sm bg-signal px-2 py-1 text-white">{item.kind}</span>
        <h3 className={`poster mt-4 ${item.big ? "text-6xl" : "text-5xl"}`}>{item.title}</h3>
        <p className="mt-1 font-mono text-sm text-white/70">{item.numbers}</p>
        <ul className="mt-4 space-y-1.5 text-sm text-white/85">
          {item.points.map((point) => (
            <li key={point} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rotate-45 bg-signal" />{point}</li>
          ))}
        </ul>
      </div>
    </Link>
  );
}

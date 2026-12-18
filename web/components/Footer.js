import Link from "next/link";
import { Logo } from "./ui/Logo";

export function Footer() {
  return (
    <footer className="bg-stage text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <Logo invert />
          <p className="mt-4 max-w-sm text-sm text-white/60">
            Open-source ticketing for the minute sales open. Node.js, PostgreSQL, Redis and BullMQ, load tested with k6.
          </p>
        </div>
        <FooterLinks title="Product" links={[["/#how-it-works", "How it works"], ["/#use-cases", "Use cases"], ["/#load-test", "Load test"]]} />
        <FooterLinks title="Demo" links={[["/o/demo-fest", "Demo events"], ["/tickets", "My tickets"], ["/dashboard", "Organizer dashboard"]]} />
      </div>
      <div className="border-t border-stage-line">
        <div className="label mx-auto flex max-w-7xl flex-wrap justify-between gap-2 px-4 py-5 text-white/40 sm:px-6">
          <span>MIT licensed</span>
          <span>Photos from Unsplash</span>
          <span>Demo payments use Razorpay test mode</span>
        </div>
      </div>
    </footer>
  );
}

function FooterLinks({ title, links }) {
  return (
    <div>
      <h4 className="label text-white/40">{title}</h4>
      <ul className="mt-4 space-y-2.5 text-sm">
        {links.map(([href, text]) => (
          <li key={href}><Link className="text-white/80 hover:text-signal" href={href}>{text}</Link></li>
        ))}
      </ul>
    </div>
  );
}

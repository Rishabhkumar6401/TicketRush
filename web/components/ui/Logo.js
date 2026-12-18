import Link from "next/link";
import { cx } from "@/lib/cx";

// An orange ticket stub with a bolt punched through it.
export function LogoMark({ className = "size-8" }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect width="40" height="40" rx="6" fill="#111" />
      <path d="M9 11h22v6a3 3 0 0 0 0 6v6H9v-6a3 3 0 0 0 0-6Z" fill="#ff4f1f" />
      <path d="M22 14l-6 8h4l-1.5 5 6-8h-4z" fill="#111" />
    </svg>
  );
}

export function Logo({ invert }) {
  return (
    <Link href="/" className="group flex items-center gap-2">
      <LogoMark className="size-8 transition-transform duration-300 group-hover:-rotate-6" />
      <span className={cx("poster text-[1.7rem] leading-none", invert ? "text-white" : "text-ink")}>TicketRush</span>
    </Link>
  );
}

"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { LayoutDashboard, LogOut, Menu, Ticket, X } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { cx } from "@/lib/cx";
import { Logo } from "./ui/Logo";
import { Button } from "./ui/Button";

const LINKS = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#use-cases", label: "Use cases" },
  { href: "/o/demo-fest", label: "Demo events" },
];

export function Navbar() {
  const auth = useAuth();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setMobileOpen(false), [pathname]);

  return (
    <header
      className={cx(
        "sticky top-0 z-40 transition-all duration-300",
        scrolled ? "border-b border-ink bg-paper" : "border-b border-transparent bg-paper",
      )}
    >
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Logo />

        <div className="hidden items-center gap-1 md:flex">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-md px-3 py-2 text-sm font-medium text-ink-soft transition hover:bg-ink/5 hover:text-ink"
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="hidden items-center gap-2 md:flex">
          {auth.status === "authenticated" ? (
            <>
              <Button href="/tickets" variant="ghost" size="sm"><Ticket className="size-4" /> My tickets</Button>
              <Button href="/dashboard" variant="outline" size="sm"><LayoutDashboard className="size-4" /> Dashboard</Button>
              <UserMenu />
            </>
          ) : auth.status === "guest" ? (
            <>
              <Button href="/login" variant="ghost" size="sm">Log in</Button>
              <Button href="/signup?next=/dashboard" variant="signal" size="sm">Start selling</Button>
            </>
          ) : (
            <div className="h-9 w-48 skeleton" />
          )}
        </div>

        <button
          className="rounded-md p-2 text-ink hover:bg-ink/5 md:hidden"
          onClick={() => setMobileOpen((open) => !open)}
          aria-label="Menu"
        >
          {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </nav>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-ink bg-paper md:hidden"
          >
            <div className="flex flex-col gap-1 px-4 py-4">
              {LINKS.map((link) => (
                <Link key={link.href} href={link.href} className="rounded-md px-3 py-2.5 text-ink-soft hover:bg-ink/5">
                  {link.label}
                </Link>
              ))}
              <div className="my-2 h-px bg-line" />
              {auth.status === "authenticated" ? (
                <>
                  <Link href="/tickets" className="rounded-md px-3 py-2.5 text-ink-soft hover:bg-ink/5">My tickets</Link>
                  <Link href="/dashboard" className="rounded-md px-3 py-2.5 text-ink-soft hover:bg-ink/5">Dashboard</Link>
                  <button onClick={auth.logout} className="rounded-md px-3 py-2.5 text-left text-stop hover:bg-ink/5">Log out</button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Button href="/login" variant="outline">Log in</Button>
                  <Button href="/signup?next=/dashboard" variant="signal">Start selling</Button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

function UserMenu() {
  const auth = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // Close when clicking anywhere else.
  useEffect(() => {
    if (!open) return;
    const onClick = (event) => {
      if (!ref.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const initials = auth.user.name.split(/\s+/).map((word) => word[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((value) => !value)}
        className="grid size-9 place-items-center rounded-full bg-ink font-mono text-xs font-semibold text-white transition hover:bg-signal"
        aria-label="Account"
      >
        {initials}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 mt-2 w-60 rounded-lg border border-ink bg-card p-2 shadow-[4px_4px_0_0_#111]"
          >
            <div className="px-3 py-2">
              <div className="truncate font-semibold">{auth.user.name}</div>
              <div className="truncate text-xs text-muted">{auth.user.email}</div>
            </div>
            <div className="my-1 h-px bg-line" />
            <button
              onClick={async () => {
                await auth.logout();
                router.push("/");
              }}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-ink-soft hover:bg-ink/5"
            >
              <LogOut className="size-4" /> Log out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

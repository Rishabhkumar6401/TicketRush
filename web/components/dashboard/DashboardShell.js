"use client";
// Dashboard frame: a sidebar with the org switcher and sections, the page on the right.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { CalendarDays, ChevronsUpDown, ExternalLink, LayoutGrid, Plus, Users } from "lucide-react";
import { useRequireAuth } from "@/lib/auth";
import { useOrg } from "@/lib/useOrg";
import { cx } from "@/lib/cx";
import { EmptyState } from "../ui/Empty";
import { Button } from "../ui/Button";

const ROLE_TEXT = { owner: "Owner", staff: "Staff", scanner: "Gate scanner" };

export function DashboardShell({ children }) {
  const auth = useRequireAuth();
  const { orgId, org, role } = useOrg();
  const pathname = usePathname();

  if (auth.status !== "authenticated") {
    return <div className="mx-auto max-w-7xl px-4 py-10"><div className="h-[70vh] skeleton" /></div>;
  }
  if (!org) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-24">
        <EmptyState icon={Users} title="Not your organization" text="You aren't a member of this organization." action={<Button href="/dashboard">My dashboard</Button>} />
      </main>
    );
  }

  const base = `/dashboard/${orgId}`;
  const sections = [
    { href: base, text: "Overview", icon: LayoutGrid, exact: true },
    { href: `${base}/events`, text: "Events", icon: CalendarDays },
    { href: `${base}/team`, text: "Team", icon: Users },
  ];

  return (
    <div className="mx-auto grid max-w-[90rem] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[15rem_1fr] lg:gap-10 lg:py-10">
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <OrgSwitcher />
        <div className="label mt-3 text-muted">Your role: <span className="text-ink">{ROLE_TEXT[role]}</span></div>

        <nav className="mt-6 flex gap-1 overflow-x-auto lg:flex-col">
          {sections.map(({ href, text, icon: Icon, exact }) => {
            const active = exact ? pathname === href : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cx(
                  "relative flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-semibold whitespace-nowrap transition",
                  active ? "text-white" : "text-ink-soft hover:bg-ink/5",
                )}
              >
                {active && <motion.span layoutId="dashboard-nav" className="absolute inset-0 rounded-md bg-ink" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
                <Icon className="relative size-4" />
                <span className="relative">{text}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-6 hidden border-t border-line pt-6 lg:block">
          <a href={`/o/${org.slug}`} target="_blank" className="flex items-center gap-2 text-sm text-muted hover:text-signal">
            <ExternalLink className="size-4" /> Public page
          </a>
        </div>
      </aside>

      <motion.main key={pathname} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="min-w-0">
        {children}
      </motion.main>
    </div>
  );
}

function OrgSwitcher() {
  const auth = useRequireAuth();
  const { org } = useOrg();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (event) => !ref.current?.contains(event.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center gap-3 rounded-md border border-ink bg-card p-2.5 text-left transition hover:shadow-[3px_3px_0_0_#111]"
      >
        <span className="poster grid size-9 shrink-0 place-items-center rounded-md bg-signal text-2xl text-white">{org.name[0]}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{org.name}</span>
          <span className="block truncate font-mono text-[11px] text-muted">/o/{org.slug}</span>
        </span>
        <ChevronsUpDown className="size-4 text-muted" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="absolute inset-x-0 z-30 mt-2 rounded-md border border-ink bg-card p-1.5 shadow-[4px_4px_0_0_#111]"
          >
            {auth.organizations.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setOpen(false);
                  router.push(`/dashboard/${item.id}`);
                }}
                className={cx("flex w-full items-center justify-between rounded px-3 py-2 text-left text-sm hover:bg-paper", item.id === org.id && "font-semibold")}
              >
                <span className="truncate">{item.name}</span>
                <span className="label text-faint">{item.role}</span>
              </button>
            ))}
            <div className="my-1 h-px bg-line" />
            <Link href="/dashboard/new" className="flex items-center gap-2 rounded px-3 py-2 text-sm text-ink-soft hover:bg-paper">
              <Plus className="size-4" /> New organization
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

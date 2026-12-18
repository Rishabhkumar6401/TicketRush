import { cx } from "@/lib/cx";

const TONES = {
  go: "border-go/40 bg-go/10 text-go",
  warn: "border-warn/40 bg-warn/10 text-warn",
  stop: "border-stop/40 bg-stop/10 text-stop",
  signal: "border-signal/40 bg-signal/10 text-signal-dark",
  ink: "border-ink bg-ink text-white",
  plain: "border-line bg-card text-muted",
};

export function Badge({ tone = "plain", live, className, children }) {
  return (
    <span className={cx("label inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 !text-[0.66rem]", TONES[tone], className)}>
      {live && <span className="size-1.5 animate-pulse rounded-full bg-current" />}
      {children}
    </span>
  );
}

// Order, event and ticket status: label and colour, the same on every page.
const STATUS = {
  held: ["Awaiting payment", "warn"],
  paid: ["Paid", "go"],
  expired: ["Expired", "plain"],
  cancelled: ["Cancelled", "plain"],
  refund_pending: ["Refund in progress", "signal"],
  refunded: ["Refunded", "plain"],
  draft: ["Draft", "plain"],
  published: ["On sale", "go"],
  valid: ["Valid", "go"],
  void: ["Void", "plain"],
};

export function StatusBadge({ status }) {
  const [text, tone] = STATUS[status] || [status, "plain"];
  return <Badge tone={tone} live={status === "published" || status === "held"}>{text}</Badge>;
}

// A running strip of what TicketRush does, like a box office LED sign.
const ITEMS = [
  "Atomic seat locks",
  "Ten-minute holds",
  "UPI and cards via Razorpay",
  "Charged exactly once",
  "Ed25519-signed QR tickets",
  "Email queue with retries",
  "Automatic refunds",
  "Owner, staff and scanner roles",
];

export function Ticker() {
  return (
    <div className="overflow-hidden border-b border-ink bg-ink py-3.5">
      <div className="flex w-max animate-marquee items-center">
        {[...ITEMS, ...ITEMS].map((item, i) => (
          <span key={i} className="label flex items-center gap-6 pr-6 text-[0.8rem] whitespace-nowrap text-white">
            {item}
            <span className="size-2 rotate-45 bg-signal" />
          </span>
        ))}
      </div>
    </div>
  );
}

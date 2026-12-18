"use client";
// A thin bar telling visitors this is a demo and how to log in.
import { useEffect, useState } from "react";
import { X } from "lucide-react";

const STORAGE_KEY = "demo-bar-hidden";

export function DemoBar() {
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    try {
      setHidden(sessionStorage.getItem(STORAGE_KEY) === "1");
    } catch {
      setHidden(false);
    }
  }, []);

  if (hidden) return null;

  const hide = () => {
    setHidden(true);
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {}
  };

  return (
    <div className="relative z-50 bg-ink px-10 py-2 text-center font-mono text-[11px] tracking-wide text-white/80 sm:text-xs">
      <span className="mr-2 rounded-sm bg-signal px-1.5 py-0.5 font-semibold text-white">LIVE DEMO</span>
      Log in as <span className="text-white">organizer@example.com</span> or <span className="text-white">buyer@example.com</span>, password{" "}
      <span className="text-white">rush-demo-2027</span>. Payments are test mode.
      <button onClick={hide} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 hover:bg-white/15" aria-label="Hide">
        <X className="size-3.5" />
      </button>
    </div>
  );
}

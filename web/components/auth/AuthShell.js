"use client";
// Login and signup: the form on the left, a photo with what the app promises on the right.
import { motion } from "motion/react";

const POINTS = [
  ["10 min", "your seats are held while you pay"],
  ["1x", "charged, even if you click twice"],
  ["QR", "signed tickets in your inbox and in the app"],
];

export function AuthShell({ title, subtitle, children }) {
  return (
    <main className="mx-auto grid min-h-[calc(100dvh-6rem)] max-w-7xl lg:grid-cols-2">
      <div className="flex items-center justify-center px-4 py-14 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-sm"
        >
          <h1 className="poster text-6xl">{title}</h1>
          <p className="mt-3 text-ink-soft">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </motion.div>
      </div>

      <div className="relative hidden overflow-hidden border-ink lg:my-6 lg:mr-6 lg:block lg:rounded-lg lg:border">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/crowd-green.webp" alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-x-0 bottom-0 h-2/3 bg-[linear-gradient(to_top,#111_20%,transparent)]" />
        <div className="absolute inset-x-0 bottom-0 p-10 text-white">
          <p className="poster text-6xl">The pass drop, done right</p>
          <dl className="mt-8 grid grid-cols-3 border-t border-white/30">
            {POINTS.map(([value, text], i) => (
              <motion.div
                key={text}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.1 }}
                className={i > 0 ? "border-l border-white/30 pl-4 pt-4" : "pr-4 pt-4"}
              >
                <dt className="poster text-4xl text-signal">{value}</dt>
                <dd className="mt-1 text-xs text-white/75">{text}</dd>
              </motion.div>
            ))}
          </dl>
        </div>
      </div>
    </main>
  );
}

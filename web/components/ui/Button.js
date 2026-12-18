"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { Loader2 } from "lucide-react";
import { cx } from "@/lib/cx";

const VARIANTS = {
  primary: "bg-ink text-white hover:bg-signal",
  signal: "bg-signal text-white hover:bg-signal-dark",
  outline: "border border-ink text-ink hover:bg-ink hover:text-white",
  ghost: "text-ink-soft hover:bg-ink/5 hover:text-ink",
  danger: "border border-stop text-stop hover:bg-stop hover:text-white",
  invert: "bg-white text-ink hover:bg-signal hover:text-white",
  "outline-invert": "border border-white/40 text-white hover:border-white hover:bg-white hover:text-ink",
};

const SIZES = {
  sm: "h-9 px-3.5 text-sm gap-1.5",
  md: "h-11 px-5 text-sm gap-2",
  lg: "h-14 px-7 text-base gap-2.5",
};

// <Button>, or a link that looks like one when href is given.
export function Button({ variant = "primary", size = "md", href, loading, disabled, className, children, ...props }) {
  const classes = cx(
    "relative inline-flex items-center justify-center rounded-md font-semibold whitespace-nowrap transition-colors duration-200",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal",
    "disabled:opacity-40 disabled:pointer-events-none",
    VARIANTS[variant],
    SIZES[size],
    className,
  );

  if (href) {
    return <Link href={href} className={classes} {...props}>{children}</Link>;
  }

  return (
    <motion.button whileTap={{ scale: 0.97 }} disabled={disabled || loading} className={classes} {...props}>
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </motion.button>
  );
}

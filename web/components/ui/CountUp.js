"use client";
// A number that counts up when it scrolls into view.
import { useEffect, useRef, useState } from "react";
import { animate, useInView } from "motion/react";

export function CountUp({ value, format = (n) => Math.round(n).toLocaleString("en-IN"), duration = 1.4 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, value, { duration, ease: [0.16, 1, 0.3, 1], onUpdate: setShown });
    return () => controls.stop();
  }, [inView, value, duration]);

  return <span ref={ref}>{format(shown)}</span>;
}

"use client";

import { useEffect, useRef, useState } from "react";

interface LiveStatProps {
  value: number;
  format?: (n: number) => string;
  durationMs?: number;
  className?: string;
}

/**
 * Counts up from 0 to `value` on mount (and re-animates when `value` changes),
 * the way crypto dashboards do. Falls back to the raw value if reduced-motion.
 */
export default function LiveStat({
  value,
  format = (n) => Math.round(n).toLocaleString("en-US"),
  durationMs = 1200,
  className = "",
}: LiveStatProps) {
  const [display, setDisplay] = useState(0);
  const fromRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || durationMs <= 0) {
      setDisplay(value);
      return;
    }

    const from = fromRef.current;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / durationMs);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(from + (value - from) * eased);
      if (p < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        fromRef.current = value;
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      fromRef.current = value;
    };
  }, [value, durationMs]);

  return <span className={className}>{format(display)}</span>;
}

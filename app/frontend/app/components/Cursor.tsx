"use client";

import { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

// Custom trailing cursor with mix-blend-difference (inverts over content) that
// grows over interactive elements. Only mounts on fine pointers; hides the
// native cursor while active. Respects reduced-motion by simply not mounting.
export default function Cursor() {
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const cfg = { stiffness: 500, damping: 40, mass: 0.6 };
  const sx = useSpring(x, cfg);
  const sy = useSpring(y, cfg);
  const [hover, setHover] = useState(false);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduce) return;
    setEnabled(true);
    document.body.style.cursor = "none";

    const move = (e: MouseEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
    };
    const over = (e: MouseEvent) => {
      const t = e.target as HTMLElement | null;
      setHover(!!t?.closest("a, button, input, [data-cursor]"));
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseover", over);
    return () => {
      document.body.style.cursor = "";
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseover", over);
    };
  }, [x, y]);

  if (!enabled) return null;

  return (
    <motion.div
      aria-hidden
      style={{ left: sx, top: sy }}
      className="pointer-events-none fixed top-0 left-0 z-[100] -translate-x-1/2 -translate-y-1/2 mix-blend-difference"
    >
      <motion.span
        animate={{ scale: hover ? 2.6 : 1 }}
        transition={{ type: "spring", stiffness: 400, damping: 28 }}
        className="block h-4 w-4 rounded-full bg-white"
      />
    </motion.div>
  );
}

"use client";

import { useEffect, useRef } from "react";

/**
 * Money / numbers count up the first time they scroll into view (MOTION.md: "money counts up on first view").
 * Server-renders the final value, so the page is correct without JS and for reduced-motion users.
 */
export function CountUp({ value, suffix = "", ms = 900 }: { value: number; suffix?: string; ms?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const fmt = (n: number) => `${Math.round(n).toLocaleString("en-US")}${suffix}`;

  useEffect(() => {
    const el = ref.current;
    if (!el || value <= 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const t0 = performance.now();
        const tick = (now: number) => {
          const p = Math.min(1, (now - t0) / ms);
          el.textContent = fmt(value * (1 - Math.pow(2, -10 * p))); // expo-out, matches --ease-out
          if (p < 1) raf = requestAnimationFrame(tick);
          else el.textContent = fmt(value);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, suffix, ms]);

  return (
    <span ref={ref} className="tabular-nums">
      {fmt(value)}
    </span>
  );
}

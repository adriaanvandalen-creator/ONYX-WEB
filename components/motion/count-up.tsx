"use client";

import { gsap } from "gsap";
import { useRef } from "react";
import { cn } from "@/lib/utils";
import { useInViewOnce } from "./in-view";
import { useMotion } from "./motion-provider";

const nf = new Intl.NumberFormat("en-US");

/** Counts up from zero once. The final value is in the HTML, so it is right without JavaScript. */
export function CountUp({ value, suffix = "", className }: { value: number; suffix?: string; className?: string }) {
  const { enabled } = useMotion();
  const num = useRef<HTMLSpanElement>(null);
  const ref = useInViewOnce<HTMLSpanElement>(() => {
    const el = num.current;
    if (!enabled || !el) return;
    const state = { v: 0 };
    gsap.to(state, { v: value, duration: 1.8, ease: "power3.out", onUpdate: () => (el.textContent = nf.format(Math.round(state.v)) + suffix) });
  });
  return (
    <span ref={ref} className={cn("tabular", className)}>
      <span className="sr-only">{nf.format(value) + suffix}</span>
      <span ref={num} aria-hidden>{nf.format(value) + suffix}</span>
    </span>
  );
}

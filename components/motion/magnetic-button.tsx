"use client";

import { gsap } from "gsap";
import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useMotion, useScene } from "./motion-provider";

const RADIUS = 60;
const PULL = 10;

/** Pulls its child up to 10px toward the cursor inside a 60px halo. Wrap a Button or link. */
export function MagneticButton({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const { finePointer } = useMotion();

  useScene(ref, () => {
    const el = ref.current;
    if (!el || !finePointer) return;
    const target = el.querySelector<HTMLElement>("[data-magnet]")!;
    const fast = { duration: 0.35, ease: "power3.out" };
    const x = gsap.quickTo(target, "x", fast), y = gsap.quickTo(target, "y", fast);
    let active = false;
    const move = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      const dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2);
      const near = Math.abs(dx) < b.width / 2 + RADIUS && Math.abs(dy) < b.height / 2 + RADIUS;
      if (near) {
        const px = (dx / (b.width / 2 + RADIUS)) * PULL, py = (dy / (b.height / 2 + RADIUS)) * PULL;
        x(px); y(py);
      } else if (active) { x(0); y(0); }
      active = near;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [finePointer]);

  return (
    <span ref={ref} className={cn("relative inline-flex", className)}>
      <span data-magnet className="relative inline-flex w-full">{children}</span>
    </span>
  );
}

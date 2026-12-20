"use client";

import { gsap } from "gsap";
import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useMotion, useScene } from "./motion-provider";

/** 3D tilt toward the cursor (max 9 degrees) with a moving specular sheen. Off on touch. */
export function TiltCard({ children, className, max = 9 }: { children: ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const { finePointer } = useMotion();

  useScene(ref, () => {
    const el = ref.current;
    if (!el || !finePointer) return;
    const inner = el.querySelector<HTMLElement>("[data-tilt-inner]")!;
    const sheen = el.querySelector<HTMLElement>("[data-tilt-sheen]")!;
    const opts = { duration: 0.52, ease: "power3.out" };
    const rx = gsap.quickTo(inner, "rotationX", opts), ry = gsap.quickTo(inner, "rotationY", opts);
    const sx = gsap.quickTo(sheen, "xPercent", opts), sy = gsap.quickTo(sheen, "yPercent", opts);
    const enter = () => {
      inner.style.willChange = "transform";
      gsap.to(inner, { scale: 1.02, duration: 0.52 });
      gsap.to(sheen, { opacity: 1, duration: 0.3 });
    };
    const move = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      const x = (e.clientX - b.left) / b.width - 0.5, y = (e.clientY - b.top) / b.height - 0.5;
      rx(-y * max * 2); ry(x * max * 2); sx(x * 100); sy(y * 100);
    };
    const leave = () => {
      rx(0); ry(0);
      gsap.to(inner, { scale: 1, duration: 0.52, onComplete: () => void (inner.style.willChange = "") });
      gsap.to(sheen, { opacity: 0, duration: 0.3 });
    };
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [finePointer, max]);

  return (
    <div ref={ref} className={cn("relative", className)} style={{ perspective: "1000px" }}>
      <div data-tilt-inner className="relative h-full">
        {children}
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div data-tilt-sheen className="absolute inset-[-50%] opacity-0" style={{ background: "radial-gradient(closest-side, rgb(var(--onyx-chrome-1-rgb) / .16), transparent 60%)" }} />
        </div>
      </div>
    </div>
  );
}

"use client";

import { gsap } from "gsap";
import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useScene } from "./motion-provider";

/** Moves with scroll at a fraction of page speed. Positive lags behind, negative runs ahead. */
export function ParallaxLayer({ speed = 0.2, children, className }: { speed?: number; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useScene(ref, () => {
    gsap.fromTo(ref.current, { yPercent: -speed * 50 }, { yPercent: speed * 50, ease: "none", scrollTrigger: { trigger: ref.current!.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
  }, [speed]);
  return <div ref={ref} className={cn(className)}>{children}</div>;
}

"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Pause, Play } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useMotion, useScene } from "./motion-provider";

/** Endless ticker with a pause button. Also pauses on hover or focus, reverses when the scroll direction flips, and speeds up while the page is scrolled. */
export function Marquee({ children, seconds = 36, reverse, className, gapClassName = "gap-10 pr-10" }: { children: ReactNode; seconds?: number; reverse?: boolean; className?: string; gapClassName?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const held = useRef(false), sync = useRef(() => {});
  const [stopped, setStopped] = useState(false);
  const { enabled } = useMotion();
  useScene(ref, () => {
    const el = ref.current!;
    const tween = gsap.fromTo(el.firstElementChild, { xPercent: 0 }, { xPercent: -50, duration: seconds, ease: "none", repeat: -1 });
    // Start far enough in that reversing never runs out of timeline.
    tween.totalTime(seconds * 50);
    const base = reverse ? -1 : 1;
    let dir = 1, paused = false;
    const apply = () => gsap.to(tween, { timeScale: paused || held.current ? 0 : base * dir, duration: 0.6, overwrite: true });
    sync.current = apply;
    tween.timeScale(held.current ? 0 : base);
    const settle = gsap.delayedCall(0.16, apply).pause();
    ScrollTrigger.create({ trigger: el, start: "top bottom", end: "bottom top", onUpdate: (s) => {
      const rush = Math.min(9, Math.abs(s.getVelocity()) / 260), turned = s.direction !== dir;
      dir = s.direction;
      if (paused || held.current) return;
      if (rush > 0.5) { gsap.to(tween, { timeScale: base * dir * (1 + rush), duration: 0.2, overwrite: true }); settle.restart(true); }
      else if (turned) apply();
    }, onToggle: (s) => (s.isActive ? tween.play() : tween.pause()) });
    const pause = () => { paused = true; apply(); }, play = () => { paused = false; apply(); };
    el.addEventListener("pointerenter", pause);
    el.addEventListener("pointerleave", play);
    el.addEventListener("focusin", pause);
    el.addEventListener("focusout", play);
    return () => {
      el.removeEventListener("pointerenter", pause);
      el.removeEventListener("pointerleave", play);
      el.removeEventListener("focusin", pause);
      el.removeEventListener("focusout", play);
    };
  }, [seconds, reverse]);
  return (
    <div className={cn("relative", className)}>
      <div ref={ref} className="mask-fade-x no-scrollbar overflow-x-auto overflow-y-hidden">
        <div className="flex w-max">
          <div className={cn("flex shrink-0 items-center", gapClassName)}>{children}</div>
          <div aria-hidden inert className={cn("flex shrink-0 items-center", gapClassName)}>{children}</div>
        </div>
      </div>
      {enabled && (
        <button type="button" aria-label={stopped ? "Play the moving strip" : "Pause the moving strip"} onClick={() => { held.current = !stopped; setStopped(!stopped); sync.current(); }} className="press absolute bottom-3 right-3 z-10 grid h-9 w-9 place-items-center bg-void/80 text-text hover:bg-void md:right-8">
          {stopped ? <Play className="h-4 w-4" aria-hidden /> : <Pause className="h-4 w-4" aria-hidden />}
        </button>
      )}
    </div>
  );
}

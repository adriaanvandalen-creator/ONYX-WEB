"use client";

import { gsap } from "gsap";
import { usePathname } from "next/navigation";
import { Fragment, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useScene } from "./motion-provider";

/** The dashboard shows some of these sections as previews. They hold still there. */
const usePreview = () => usePathname().startsWith("/dashboard");

/**
 * A photo slightly larger than its frame that glides and settles inside it as
 * the page scrolls. The parent is the frame: relative and overflow-hidden.
 * The smallest zoom always covers the longest glide, so no edge ever shows.
 */
export function Drift({ children, zoom = 1.3, shift = 7, className }: { children: ReactNode; zoom?: number; shift?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null), preview = usePreview();
  useScene(ref, () => {
    if (preview) return;
    gsap.fromTo(ref.current, { scale: zoom, yPercent: -shift }, { scale: 1 + shift / 48, yPercent: shift, ease: "none", scrollTrigger: { trigger: ref.current!.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
  }, [preview]);
  return <div ref={ref} data-drift="" className={cn("absolute inset-0", className)}><div data-glide="" className="absolute inset-0">{children}</div></div>;
}

/** Drives in from the side while it enters the screen, at the speed of the scroll. */
export function SlideIn({ children, from = "left", className }: { children: ReactNode; from?: "left" | "right"; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useScene(ref, () => {
    const side = from === "left" ? -1 : 1;
    // The outer box stays put, so it is safe to measure. Only the inner one moves.
    gsap.fromTo(ref.current!.firstElementChild, { xPercent: 42 * side, rotate: 2.5 * side, opacity: 0 }, { xPercent: 0, rotate: 0, opacity: 1, ease: "power2.out", scrollTrigger: { trigger: ref.current, start: "top 100%", end: "clamp(top 60%)", scrub: 0.4 } });
  }, [from]);
  return <div ref={ref} className={className}><div className="h-full">{children}</div></div>;
}

/** Text that lights up word by word as it is read past. */
export function ScrollWords({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useScene(ref, () => {
    gsap.fromTo(ref.current!.children, { opacity: 0.2 }, { opacity: 1, ease: "none", stagger: 0.12, scrollTrigger: { trigger: ref.current, start: "top 88%", end: "clamp(bottom 58%)", scrub: true } });
  }, [text]);
  return <p ref={ref} className={className}>{text.split(/\s+/).map((w, i) => <Fragment key={i}>{i > 0 && " "}<span>{w}</span></Fragment>)}</p>;
}

/** Opening photo of an inner page: sinks and grows as the page leaves it. */
export function HeroPhoto({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useScene(ref, () => {
    gsap.fromTo(ref.current, { yPercent: 0, scale: 1 }, { yPercent: 24, scale: 1.18, ease: "none", scrollTrigger: { trigger: ref.current!.parentElement, start: "top top", end: "bottom top", scrub: true } });
  });
  return <div ref={ref} className="absolute inset-0">{children}</div>;
}

/** Words of an opening block: rise and fade a little quicker than the photo behind them. */
export function HeroCopy({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useScene(ref, () => {
    gsap.fromTo(ref.current, { y: 0, opacity: 1 }, { y: -70, opacity: 0.1, ease: "none", scrollTrigger: { trigger: ref.current!.parentElement, start: "top top", end: "bottom 12%", scrub: true } });
  });
  return <div ref={ref} className={className}>{children}</div>;
}

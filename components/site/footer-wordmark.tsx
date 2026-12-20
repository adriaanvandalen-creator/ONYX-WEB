"use client";

import { gsap } from "gsap";
import { useRef } from "react";
import { useScene } from "@/components/motion/motion-provider";

/** Full-width wordmark. Its letters rise into place one by one as the page ends. */
export function FooterWordmark({ title }: { title: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useScene(ref, () => {
    gsap.fromTo("[data-letter]", { yPercent: 105 }, { yPercent: 0, ease: "power2.out", stagger: 0.14, scrollTrigger: { trigger: ref.current, start: "top 96%", end: "clamp(bottom 92%)", scrub: 0.3 } });
  });
  return (
    <div ref={ref} aria-hidden className="container overflow-hidden">
      <p className="display whitespace-nowrap pb-[0.06em] text-[clamp(5rem,28vw,24.5rem)] leading-[0.9] text-chrome-1">{[...title].map((c, i) => <span key={i} data-letter="" className="inline-block whitespace-pre">{c}</span>)}</p>
    </div>
  );
}

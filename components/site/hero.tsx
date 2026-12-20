"use client";

import { gsap } from "gsap";
import { ChevronDown } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { MagneticButton } from "@/components/motion/magnetic-button";
import { useScene } from "@/components/motion/motion-provider";
import { ScrollWords } from "@/components/motion/scroll-fx";
import { SplitText } from "@/components/motion/split-text";
import { Button } from "@/components/ui/button";
import { MIN_AGE } from "@/lib/age";
import { FULL_SCREEN } from "@/lib/photo-sizes";
import { AgeMark } from "./age";

/**
 * Two full-screen photographs. The cars hold still (position: sticky, so it
 * works without JavaScript) while the city rises over them as a smaller frame
 * that opens to full width. The headline parts, the cars push in and darken,
 * and the welcome text lights up word by word. All of it follows the scroll.
 */
export function Hero({ headline, subline, fact, introTitle, introBody }: { headline: string; subline: string; fact: string; introTitle: string; introBody: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useScene(ref, () => {
    const cover = { trigger: "[data-second]", start: "top bottom", end: "top top", scrub: true };
    gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: cover })
      .to("[data-shot]", { scale: 1.28, duration: 1 }, 0)
      .to("[data-copy] .split", { x: (i: number) => (i % 2 ? 0.3 : -0.16) * window.innerWidth, duration: 1 }, 0)
      .to("[data-copy]", { yPercent: -14, opacity: 0, duration: 0.75 }, 0)
      .to("[data-veil]", { opacity: 0.72, duration: 1 }, 0)
      .fromTo("[data-frame]", { scale: 0.62 }, { scale: 1, duration: 1, immediateRender: true }, 0);
    gsap.fromTo("[data-city]", { yPercent: -9, scale: 1.2 }, { yPercent: 9, scale: 1, ease: "none", scrollTrigger: { trigger: "[data-second]", start: "top bottom", end: "bottom top", scrub: true } });
  });

  return (
    <div ref={ref} className="relative">
      <section aria-label="Introduction" className="sticky top-0 h-svh min-h-[580px] overflow-hidden">
        <div data-shot className="absolute inset-0 origin-[50%_60%]">
          <Image src="/photos/cars-red-wall.webp" alt="Three sports cars parked at night with their headlights on" fill priority sizes={FULL_SCREEN} className="shot-in object-cover object-[55%_60%] md:object-[50%_62%]" />
        </div>
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(rgb(var(--onyx-void-rgb)/0.5),transparent_24%,transparent_60%,rgb(var(--onyx-void-rgb)/0.86)_96%)]" />
        <div data-copy className="container relative flex h-full flex-col justify-between pb-10 pt-[calc(var(--header-h)+1rem)] md:pb-14">
          <SplitText auto as="h1" text={headline} delay={120} step={55} className="display text-[min(25vw,24svh)] leading-[0.94] text-chrome-1" />
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
            <div className="lift text-chrome-1">
              <p className="mb-3 flex items-center gap-3 text-[1.1rem] font-semibold"><AgeMark className="h-9 px-2 text-[1.35rem]" />Only for players {MIN_AGE} and older</p>
              {fact && <p className="text-[clamp(1.35rem,2.4vw,2rem)] font-semibold leading-tight">{fact}</p>}
              <p className="mt-2 text-[1.1rem] text-text/90">{subline}</p>
            </div>
            <div className="rise flex flex-wrap gap-3 [--delay:260ms]">
              <MagneticButton><Button asChild size="lg"><Link href="/packages">View packages</Link></Button></MagneticButton>
              <MagneticButton><Button asChild size="lg" variant="light"><Link href="/join">How to join</Link></Button></MagneticButton>
            </div>
          </div>
          <ChevronDown aria-hidden className="chevron-pulse absolute bottom-3 left-1/2 hidden h-7 w-7 -translate-x-1/2 text-chrome-1 md:block" />
        </div>
        <div data-veil aria-hidden className="pointer-events-none absolute inset-0 bg-void opacity-0" />
      </section>

      <section data-second aria-labelledby="intro-title" className="relative z-10 flex min-h-svh flex-col justify-end">
        <div data-frame className="absolute inset-0 origin-top overflow-hidden bg-void">
        <div data-city className="absolute inset-x-0 -inset-y-[10%]">
          <Image src="/photos/johannesburg-dusk.webp" alt="Johannesburg at dusk, seen from above the city centre" fill sizes="(max-width: 767px) and (min-resolution: 2.5dppx) 75vh, (max-width: 767px) 130vh, (max-aspect-ratio: 16/9) 200vh, 110vw" className="object-cover object-[46%_50%]" />
        </div>
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(transparent_30%,rgb(var(--onyx-void-rgb)/0.72)_66%,var(--onyx-void))]" />
        </div>
        <div className="container relative grid gap-x-16 gap-y-6 pb-16 pt-40 lg:grid-cols-[1fr_1.1fr] lg:items-end lg:pb-24">
          <SplitText id="intro-title" text={introTitle} step={40} className="display text-[clamp(2.8rem,7vw,6rem)] text-chrome-1" />
          <div>
            <div className="grid max-w-[56ch] gap-4 text-[1.15rem] leading-relaxed text-text">{introBody.split(/\n{2,}/).map((p) => <ScrollWords key={p.slice(0, 24)} text={p} />)}</div>
            <p className="mt-6 flex flex-wrap gap-x-8 gap-y-3"><Link href="/features" className="text-link">What is in the city</Link><Link href="/rules" className="text-link">Read the rules</Link></p>
          </div>
        </div>
      </section>
    </div>
  );
}

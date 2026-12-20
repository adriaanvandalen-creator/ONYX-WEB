"use client";

import { gsap } from "gsap";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useMotion, useScene } from "@/components/motion/motion-provider";
import { Reveal } from "@/components/motion/reveal";
import { Drift } from "@/components/motion/scroll-fx";
import type { PublicFeature } from "@/lib/data/public";
import { cn } from "@/lib/utils";
import { Icon } from "./icons";

/**
 * One large photograph holds still while the words for each chapter scroll past
 * it, and each new picture slides up over the last one as its chapter arrives.
 * Phones get each picture above its own words. With motion turned down the
 * pictures cross-fade in place instead.
 */
export function PhotoChapters({ items }: { items: PublicFeature[] }) {
  const [active, setActive] = useState(0);
  const steps = useRef<(HTMLLIElement | null)[]>([]), stack = useRef<HTMLDivElement>(null);
  const { enabled } = useMotion();
  useScene(stack, () => {
    Array.from(stack.current!.children).forEach((frame, i, all) => {
      if (!i) return;
      gsap.timeline({ defaults: { ease: "none", duration: 1 }, scrollTrigger: { trigger: steps.current[i], start: "top 88%", end: "top 22%", scrub: true } })
        .fromTo(frame, { yPercent: 100 }, { yPercent: 0, immediateRender: true }, 0)
        .fromTo(frame.firstElementChild, { yPercent: -62, scale: 1.2 }, { yPercent: 0, scale: 1, immediateRender: true }, 0)
        .to(all[i - 1].firstElementChild, { scale: 1.14 }, 0);
    });
  }, [items.length]);
  useEffect(() => {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.i))), { rootMargin: "-50% 0px -50% 0px" });
    steps.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [items.length]);

  return (
    <div className="container grid gap-x-14 lg:grid-cols-[7fr_5fr]">
      <div className="hidden lg:block">
        <div ref={stack} className="sticky top-[calc(var(--header-h)+1rem)] h-[calc(100svh-var(--header-h)-3rem)] max-h-[760px] overflow-hidden bg-panel">
          {items.map((f, i) => (
            <div key={f.id} className={cn("absolute inset-0 overflow-hidden", !enabled && "transition-opacity duration-500", enabled || i === active ? "opacity-100" : "opacity-0")}>
              <div className="absolute inset-0"><Image src={f.image} alt="" fill sizes="58vw" priority={i === 0} className="object-cover" /></div>
            </div>
          ))}
        </div>
      </div>
      <ol className="grid gap-16 lg:gap-0">
        {items.map((f, i) => (
          <li key={f.id} data-i={i} ref={(el) => { steps.current[i] = el; }} className="flex flex-col justify-center lg:min-h-[78svh]">
            <div className="relative mb-6 aspect-[4/3] overflow-hidden bg-panel lg:hidden"><Drift><Image src={f.image} alt="" fill sizes="100vw" className="object-cover" /></Drift></div>
            <div className={cn("transition-opacity duration-500", i === active ? "lg:opacity-100" : "lg:opacity-40")}>
              <h2 className="display text-[clamp(2.2rem,4.4vw,3.8rem)] text-chrome-1">{f.title}</h2>
              <p className="mt-4 max-w-[44ch] text-[1.15rem] leading-relaxed text-text/85">{f.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The rest of the list in three sizes, so no picture sits in a row of equals. */
export function FeatureMosaic({ items }: { items: PublicFeature[] }) {
  const SPAN = ["md:col-span-7 md:row-span-2", "md:col-span-5", "md:col-span-5", "md:col-span-12"];
  return (
    <ul className="container grid gap-x-8 gap-y-14 md:grid-cols-12">
      {items.map((f, i) => {
        const slot = i % 4, wide = slot === 3 || (i === items.length - 1 && slot === 0);
        return (
          <Reveal as="li" key={f.id} className={cn(wide ? "md:col-span-12" : SPAN[slot], wide && "grid items-center gap-8 md:grid-cols-[1.6fr_1fr]")}>
            <div className={cn("relative overflow-hidden bg-panel", slot === 0 && !wide ? "aspect-[4/3] md:aspect-[4/4.1]" : wide ? "aspect-[16/8]" : "aspect-[3/2]")}>
              <Drift><Image src={f.image} alt="" fill sizes={wide || slot === 0 ? "(max-width: 768px) 100vw, 900px" : "(max-width: 768px) 100vw, 620px"} className="object-cover" /></Drift>
            </div>
            <div className={cn(!wide && "mt-5")}>
              <h2 className="flex items-center gap-3 text-[1.7rem] font-semibold leading-tight text-text"><Icon name={f.icon} className="h-6 w-6 shrink-0 text-muted" />{f.title}</h2>
              <p className="mt-2 max-w-[54ch] leading-relaxed text-text/80">{f.body}</p>
            </div>
          </Reveal>
        );
      })}
    </ul>
  );
}

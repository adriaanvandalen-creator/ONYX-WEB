"use client";

import { gsap } from "gsap";
import { useRef, type ReactNode } from "react";
import { useInViewOnce } from "@/components/motion/in-view";
import { useScene } from "@/components/motion/motion-provider";

export interface JoinStep { title: string; body: ReactNode }

/** The six steps in order. The line beside them fills as you scroll. */
export function JoinSteps({ steps }: { steps: JoinStep[] }) {
  const list = useRef<HTMLOListElement>(null), line = useRef<HTMLSpanElement>(null);
  useScene(list, () => {
    gsap.fromTo(line.current, { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: list.current, start: "top 62%", end: "bottom 62%", scrub: 0.4 } });
  }, [steps.length]);
  return (
    <ol ref={list} className="relative">
      <span aria-hidden className="absolute bottom-0 left-[23px] top-0 w-0.5 bg-chrome-1/15" />
      <span ref={line} aria-hidden className="absolute bottom-0 left-[23px] top-0 w-0.5 origin-top bg-chrome-1" />
      {steps.map((s, i) => <Step key={s.title} n={i + 1} step={s} />)}
    </ol>
  );
}

function Step({ n, step }: { n: number; step: JoinStep }) {
  const ref = useInViewOnce<HTMLLIElement>();
  return (
    <li ref={ref} className="group/step relative grid grid-cols-[48px_1fr] gap-x-6 pb-14 last:pb-2">
      <span aria-hidden className="tabular relative grid h-12 w-12 place-items-center border-2 border-chrome-1/25 bg-void text-lg font-bold text-muted transition-colors duration-500 group-data-[in]/step:border-chrome-1 group-data-[in]/step:bg-chrome-1 group-data-[in]/step:text-void">{n}</span>
      <div className="pt-1.5">
        <h2 className="text-[1.7rem] font-semibold leading-tight text-text">{step.title}</h2>
        <div className="mt-3 max-w-[56ch] leading-relaxed text-text/85">{step.body}</div>
      </div>
    </li>
  );
}

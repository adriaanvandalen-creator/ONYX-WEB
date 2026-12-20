"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowLeft, ArrowRight, MoveHorizontal } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useMotion, useScene } from "./motion-provider";

interface Props {
  /** Accessible name of the region. */
  label: string;
  header?: ReactNode;
  items: ReactNode[];
  itemClassName?: string;
  /** Names under the progress rail. */
  rail?: string[];
  /** Show 01 / 08. */
  counter?: boolean;
  /** Lift the active item and quieten the rest. */
  emphasis?: boolean;
  /** False keeps it a swipeable row on every screen. One pinned section a page is plenty. */
  pin?: boolean;
  className?: string;
}

/**
 * Mouse and trackpad: the section sticks while its track slides sideways with
 * page scroll, and lets go at both ends. Touch, small screens and reduced
 * motion: a native snap carousel with dots. A mouse can also drag either one. The server renders the carousel,
 * so it also works before (or without) JavaScript.
 */
export function HorizontalScroll({ label, header, items, itemClassName, rail, counter, emphasis, pin = true, className }: Props) {
  const { enabled, finePointer, scrollTo } = useMotion();
  const outer = useRef<HTMLElement>(null), view = useRef<HTMLDivElement>(null), track = useRef<HTMLUListElement>(null), bar = useRef<HTMLDivElement>(null);
  const [wide, setWide] = useState(false);
  const [active, setActive] = useState(0);
  const [overflowing, setOverflowing] = useState(true);
  const n = items.length;
  const pinned = pin && enabled && finePointer && wide && n > 1 && overflowing;

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px) and (min-height: 620px)");
    const sync = () => {
      setWide(mq.matches);
      if (track.current && view.current) setOverflowing(track.current.scrollWidth > view.current.clientWidth + 40);
    };
    sync();
    mq.addEventListener("change", sync);
    window.addEventListener("resize", sync);
    return () => {
      mq.removeEventListener("change", sync);
      window.removeEventListener("resize", sync);
    };
  }, []);

  useScene(
    outer,
    () => {
      const root = outer.current!, t = track.current!, v = view.current!;
      if (!pinned) {
        // Rolls in from the right as the section arrives.
        gsap.fromTo(v, { x: () => Math.min(420, window.innerWidth * 0.55) }, { x: 0, ease: "power1.out", scrollTrigger: { trigger: root, start: "top 90%", end: "clamp(top 30%)", scrub: 0.3, invalidateOnRefresh: true } });
        return;
      }
      v.scrollLeft = 0;
      const distance = () => Math.max(0, t.scrollWidth - v.clientWidth);
      const size = () => void (root.style.height = `${window.innerHeight + distance()}px`);
      size();
      ScrollTrigger.addEventListener("refreshInit", size);
      const slide = gsap.to(t, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: root,
          start: "top top",
          end: "bottom bottom",
          scrub: true,
          invalidateOnRefresh: true,
          onUpdate: (s) => {
            setActive(Math.round(s.progress * (n - 1)));
            if (bar.current) bar.current.style.transform = `scaleX(${Math.max(0.02, s.progress)})`;
          },
        },
      });
      // Each photo glides against the direction of travel, like a view from a moving car.
      t.querySelectorAll("[data-glide]").forEach((photo) => gsap.fromTo(photo, { xPercent: -6 }, { xPercent: 6, ease: "none", scrollTrigger: { trigger: photo.closest("li"), containerAnimation: slide, start: "left right", end: "right left", scrub: true } }));
      return () => {
        ScrollTrigger.removeEventListener("refreshInit", size);
        root.style.height = "";
      };
    },
    [pinned, n],
  );

  // Carousel mode: the nearest item is the active one.
  useEffect(() => {
    const v = view.current;
    if (pinned || !v) return;
    const onScroll = () => {
      const max = v.scrollWidth - v.clientWidth;
      const p = max > 0 ? v.scrollLeft / max : 0;
      setActive(Math.round(p * (n - 1)));
      if (bar.current) bar.current.style.transform = `scaleX(${Math.max(0.02, p)})`;
    };
    onScroll();
    v.addEventListener("scroll", onScroll, { passive: true });
    return () => v.removeEventListener("scroll", onScroll);
  }, [pinned, n]);

  const go = useCallback(
    (i: number) => {
      const to = Math.max(0, Math.min(n - 1, i)), root = outer.current, v = view.current;
      if (!root || !v) return;
      if (pinned) {
        const top = root.getBoundingClientRect().top + window.scrollY;
        scrollTo(top + ((root.offsetHeight - window.innerHeight) * to) / Math.max(1, n - 1));
      } else {
        v.scrollTo({ left: ((v.scrollWidth - v.clientWidth) * to) / Math.max(1, n - 1), behavior: enabled ? "smooth" : "auto" });
      }
    },
    [pinned, n, scrollTo, enabled],
  );

  // Dragging with a mouse. Touch already swipes by itself.
  useEffect(() => {
    const v = view.current;
    if (!v || !finePointer || !overflowing) return;
    let from: { x: number; at: number } | null = null, dragging = false, snap = 0;
    const down = (e: PointerEvent) => {
      dragging = false;
      if (e.pointerType === "mouse" && e.button === 0) from = { x: e.clientX, at: pinned ? window.scrollY : v.scrollLeft };
    };
    const move = (e: PointerEvent) => {
      if (!from) return;
      const by = from.x - e.clientX;
      if (!dragging) {
        if (Math.abs(by) < 6) return;
        dragging = true;
        window.clearTimeout(snap);
        v.style.userSelect = "none";
        v.style.scrollSnapType = "none";
      }
      if (pinned) scrollTo(from.at + by, { immediate: true });
      else v.scrollLeft = from.at + by;
    };
    const up = () => {
      if (from && dragging) {
        v.style.userSelect = "";
        const max = v.scrollWidth - v.clientWidth;
        if (!pinned && max > 0) go(Math.round((v.scrollLeft / max) * (n - 1)));
        snap = window.setTimeout(() => void (v.style.scrollSnapType = ""), 600);
      }
      from = null;
    };
    // Letting go over a link must not open it.
    const click = (e: MouseEvent) => {
      if (!dragging) return;
      dragging = false;
      e.preventDefault();
      e.stopPropagation();
    };
    const noGhost = (e: Event) => e.preventDefault();
    v.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    v.addEventListener("click", click, true);
    v.addEventListener("dragstart", noGhost);
    return () => {
      window.clearTimeout(snap);
      v.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      v.removeEventListener("click", click, true);
      v.removeEventListener("dragstart", noGhost);
    };
  }, [pinned, finePointer, overflowing, n, go, scrollTo]);

  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    go(active + (e.key === "ArrowRight" ? 1 : -1));
  };

  return (
    <section ref={outer} aria-label={label} className={cn("relative", className)}>
      <div className={cn("flex flex-col justify-center overflow-x-clip", pinned ? "sticky top-0 h-svh pt-[calc(var(--header-h)*0.7)]" : "py-16")}>
        <div className="container mb-6 flex items-end justify-between gap-6 md:mb-9">
          <div className="min-w-0 flex-1">{header}</div>
          <div className="flex shrink-0 items-center gap-2">
            {counter && (
              <p className="tabular mr-3 hidden text-lg text-muted sm:block" aria-hidden>
                <span className="text-text">{active + 1}</span> of {n}
              </p>
            )}
            {overflowing && <NavButton label="Previous" disabled={active === 0} onClick={() => go(active - 1)}><ArrowLeft className="h-5 w-5" /></NavButton>}
            {overflowing && <NavButton label="Next" disabled={active === n - 1} onClick={() => go(active + 1)}><ArrowRight className="h-5 w-5" /></NavButton>}
          </div>
        </div>
        <div
          ref={view}
          role="group"
          aria-label={`${label}. Use the left and right arrow keys.`}
          tabIndex={0}
          onKeyDown={onKey}
          data-cursor={overflowing ? "Drag" : undefined}
          className={cn("outline-offset-[-2px]", pinned ? "overflow-x-clip" : "no-scrollbar snap-x snap-mandatory overflow-x-auto overscroll-x-contain")}
        >
          <ul ref={track} className="flex w-max gap-5 px-5 py-4 md:gap-8 md:px-8 xl:px-[max(2rem,calc((100vw-1280px)/2+2rem))]">
            {items.map((item, i) => (
              <li
                key={i}
                data-active={i === active}
                onFocusCapture={() => i !== active && go(i)}
                className={cn("shrink-0 snap-center", emphasis && "relative transition-transform duration-standard ease-onyx after:pointer-events-none after:absolute after:inset-0 after:bg-void after:opacity-0 after:transition-opacity after:duration-standard data-[active=false]:scale-[0.92] data-[active=true]:-translate-y-2 data-[active=true]:scale-[1.02] data-[active=false]:after:opacity-60", itemClassName)}
              >
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div className={cn("container mt-6", !overflowing && "hidden")}>
          <div className="relative h-px bg-chrome-1/20"><div ref={bar} className="absolute inset-0 h-[3px] -translate-y-px origin-left bg-chrome-1" style={{ transform: "scaleX(.02)" }} /></div>
          {rail ? (
            <ol className="mt-3 flex justify-between gap-2">
              {rail.map((r, i) => (
                <li key={r}><button type="button" onClick={() => go(i)} aria-current={i === active ? "step" : undefined} className="font-display text-sm uppercase text-muted transition-colors duration-micro hover:text-text aria-[current=step]:text-text md:text-lg">{r}</button></li>
              ))}
            </ol>
          ) : (
            !pinned && (
              <div className="mt-4 flex items-center justify-between text-sm text-muted">
                <span className="flex items-center gap-2"><MoveHorizontal className="h-4 w-4" aria-hidden /> Swipe to explore</span>
                <span className="flex gap-2" aria-hidden>{items.map((_, i) => <i key={i} className={cn("h-1 w-4 transition-colors", i === active ? "bg-chrome-1" : "bg-chrome-1/25")} />)}</span>
              </div>
            )
          )}
        </div>
      </div>
    </section>
  );
}

function NavButton({ label, children, ...props }: { label: string; children: ReactNode; disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} className="press grid h-11 w-11 place-items-center border border-chrome-1/30 text-text enabled:hover:bg-chrome-1 enabled:hover:text-void disabled:opacity-35" {...props}>{children}</button>
  );
}

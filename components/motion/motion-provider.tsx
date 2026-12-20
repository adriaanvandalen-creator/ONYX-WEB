"use client";

import { gsap } from "gsap";
import { Observer } from "gsap/Observer";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { LazyMotion, MotionConfig } from "framer-motion";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type DependencyList, type ReactNode, type RefObject } from "react";

gsap.registerPlugin(ScrollTrigger, Observer);
gsap.defaults({ ease: "power3.out", duration: 0.52 });
ScrollTrigger.config({ ignoreMobileResize: true });

const loadFeatures = () => import("./framer-features").then((m) => m.default);
const PREFERENCE = "onyx.motion";
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

interface MotionState {
  /** False while the visitor prefers reduced motion. Every scripted animation checks this one flag. */
  enabled: boolean;
  /** True for mouse/trackpad. Cursor-driven effects stay off on touch. */
  finePointer: boolean;
  /** Show the site's own pointer. Off on touch, with high contrast, and after the visitor turned animations off. */
  cursor: boolean;
  /** The device asks for less motion and the visitor has not chosen yet. */
  undecided: boolean;
  scrollTo: (target: number | string | HTMLElement, opts?: { offset?: number; immediate?: boolean }) => void;
  /** Visitor's own choice, which wins over the system setting. */
  setPreference: (animations: boolean) => void;
  /** Pause smooth scrolling while an overlay is open. */
  lock: (locked: boolean) => void;
}

const MotionContext = createContext<MotionState>({ enabled: false, finePointer: false, cursor: false, undecided: false, scrollTo: () => {}, setPreference: () => {}, lock: () => {} });

export const useMotion = () => useContext(MotionContext);

/** Runs a GSAP setup inside a context that is reverted on unmount and skipped entirely under reduced motion. */
export function useScene(scope: RefObject<HTMLElement | null>, setup: () => void | (() => void), deps: DependencyList = []) {
  const { enabled } = useMotion();
  useIsoLayoutEffect(() => {
    if (!enabled || !scope.current) return;
    const ctx = gsap.context(setup, scope.current);
    return () => ctx.revert();
  }, [enabled, ...deps]);
}

/** Global motion guard plus Lenis smooth scrolling, driven by gsap.ticker. */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(false);
  const [finePointer, setFinePointer] = useState(false);
  const [cursor, setCursor] = useState(false);
  const [undecided, setUndecided] = useState(false);
  const lenis = useRef<Lenis | null>(null);
  const pathname = usePathname();
  const inDashboard = pathname.startsWith("/dashboard");
  const resync = useRef(() => {});

  useIsoLayoutEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const contrast = window.matchMedia("(prefers-contrast: more), (forced-colors: active)");
    const sync = () => {
      const saved = localStorage.getItem(PREFERENCE);
      const on = saved ? saved === "full" : !reduce.matches;
      document.documentElement.dataset.motion = on ? "full" : "reduced";
      setEnabled(on);
      setFinePointer(fine.matches);
      setCursor(fine.matches && !contrast.matches && saved !== "reduced");
      setUndecided(!saved && reduce.matches);
    };
    resync.current = sync;
    sync();
    const queries = [reduce, fine, contrast];
    queries.forEach((q) => q.addEventListener("change", sync));
    return () => queries.forEach((q) => q.removeEventListener("change", sync));
  }, []);

  useEffect(() => {
    if (!enabled || inDashboard) return;
    const instance = new Lenis({ lerp: 0.085, wheelMultiplier: 1, syncTouch: false, anchors: true, respectReducedMotion: false, prevent: (node) => node.closest("[data-lenis-prevent],[role=dialog]") !== null });
    lenis.current = instance;
    instance.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => instance.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      instance.destroy();
      lenis.current = null;
    };
  }, [enabled, inDashboard]);

  // Accordions, late images and fonts change the page height after triggers are measured.
  useEffect(() => {
    if (!enabled || inDashboard) return;
    let height = document.body.offsetHeight, timer = 0;
    const ro = new ResizeObserver(() => {
      const next = document.body.offsetHeight;
      if (Math.abs(next - height) < 2) return;
      height = next;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => ScrollTrigger.refresh(), 220);
    });
    ro.observe(document.body);
    return () => { ro.disconnect(); window.clearTimeout(timer); };
  }, [enabled, inDashboard]);

  // Each page cleans up its own triggers via useScene. This drops any stale scroll state afterwards.
  useEffect(() => {
    if (!enabled) return;
    // Next has already set the position: the top for a new page, the old spot after Back. Only stop leftover momentum.
    lenis.current?.scrollTo(window.scrollY, { immediate: true, force: true });
    const id = window.setTimeout(() => ScrollTrigger.refresh(), 120);
    return () => window.clearTimeout(id);
  }, [pathname, enabled]);

  const scrollTo = useCallback<MotionState["scrollTo"]>((target, opts) => {
    if (lenis.current) {
      lenis.current.scrollTo(target, { offset: opts?.offset ?? 0, immediate: opts?.immediate });
      return;
    }
    const el = typeof target === "string" ? document.querySelector(target) : target;
    // scrollIntoView keeps clear of the fixed header, as Lenis does.
    if (el instanceof HTMLElement) { el.scrollIntoView(); if (opts?.offset) window.scrollBy(0, opts.offset); }
    else window.scrollTo({ top: (typeof el === "number" ? el : 0) + (opts?.offset ?? 0) });
  }, []);

  const setPreference = useCallback((animations: boolean) => {
    localStorage.setItem(PREFERENCE, animations ? "full" : "reduced");
    resync.current();
  }, []);

  const lock = useCallback((locked: boolean) => {
    if (locked) lenis.current?.stop();
    else lenis.current?.start();
    document.documentElement.style.overflow = locked ? "clip" : "";
  }, []);

  const value = useMemo(() => ({ enabled, finePointer, cursor, undecided, scrollTo, setPreference, lock }), [enabled, finePointer, cursor, undecided, scrollTo, setPreference, lock]);

  return (
    <MotionContext.Provider value={value}>
      <MotionConfig reducedMotion={enabled ? "never" : "always"} transition={{ duration: 0.52, ease: [0.215, 0.61, 0.355, 1] }}>
        <LazyMotion features={loadFeatures} strict>
          {children}
        </LazyMotion>
      </MotionConfig>
    </MotionContext.Provider>
  );
}


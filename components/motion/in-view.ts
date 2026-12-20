"use client";

import { useEffect, useRef } from "react";

/** One observer for every reveal on the page. Each element fires once, then is released. */
let observer: IntersectionObserver | null = null;
const callbacks = new WeakMap<Element, () => void>();

function getObserver() {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        // Anything already scrolled past counts as seen, so jumping down the page never leaves gaps.
        if (!entry.isIntersecting && entry.boundingClientRect.top > 0) continue;
        callbacks.get(entry.target)?.();
        callbacks.delete(entry.target);
        observer?.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -12% 0px", threshold: 0 },
  );
  return observer;
}

/** Calls `onEnter` once when the element scrolls into view, and marks it with data-in. */
export function useInViewOnce<T extends HTMLElement>(onEnter?: () => void) {
  const ref = useRef<T>(null);
  const cb = useRef(onEnter);
  cb.current = onEnter;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = getObserver();
    callbacks.set(el, () => {
      el.dataset.in = "";
      cb.current?.();
    });
    io.observe(el);
    return () => {
      io.unobserve(el);
      callbacks.delete(el);
    };
  }, []);
  return ref;
}

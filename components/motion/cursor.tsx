"use client";

import { gsap } from "gsap";
import { useEffect, useRef } from "react";
import { useMotion } from "./motion-provider";

/** Places where people type or pick from a list keep the normal pointer. */
const NATIVE = "input:not([type=checkbox], [type=radio], [type=button], [type=submit]), textarea, select, [contenteditable=true]";
const CONTROL = "a, button, label, summary, input, [role=button], [role=menuitem], [role=tab], [role=option]";

/**
 * The site's own pointer: a dot that sits exactly where the mouse is and a ring
 * that trails it. The ring opens over links and buttons, and turns into a
 * labelled disc over anything with data-cursor="View". Only for a real mouse,
 * and never when the visitor asks for high contrast or turned animations off.
 * With reduced motion the ring stays on the dot instead of trailing.
 */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  const { cursor, enabled } = useMotion();

  useEffect(() => {
    const el = ref.current;
    if (!cursor || !el) return;
    const root = document.documentElement;
    const [dot, ring, disc] = Array.from(el.children) as HTMLElement[];
    const label = disc.firstElementChild as HTMLElement;
    const at = { x: 0, y: 0 }, lag = { x: 0, y: 0 };
    let mode = "off", stale = false, probed = 0;

    const set = (next: string, text?: string) => {
      if (text) label.textContent = text;
      if (next === mode) return;
      // Coming back on screen: start at the pointer, not where it left.
      if (mode === "off") { lag.x = at.x; lag.y = at.y; }
      mode = next;
      el.dataset.mode = next;
    };
    const read = (target: Element | null) => {
      if (target?.closest(NATIVE)) return set("native");
      const zone = target?.closest<HTMLElement>("[data-cursor]"), control = target?.closest(CONTROL);
      // Links inside a draggable row are links first. A card that is one big link keeps its label.
      const plain = control && zone !== control && (control.tagName !== "A" || zone?.dataset.cursor === "Drag");
      if (zone && !plain) return set("label", zone.dataset.cursor);
      set(control ? "control" : "idle");
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") { delete root.dataset.pointer; return set("off"); }
      at.x = e.clientX;
      at.y = e.clientY;
      root.dataset.pointer = "custom";
      dot.style.transform = `translate3d(${at.x}px, ${at.y}px, 0)`;
      read(e.target as Element | null);
    };
    const down = () => void (el.dataset.down = "");
    const up = () => void delete el.dataset.down;
    const leave = () => set("off");
    const scrolled = () => void (stale = true);
    const tick = (time: number) => {
      if (mode === "off") return;
      // The page moves and changes under a still mouse, so look again at what is there.
      if (time - probed > (stale ? 0.12 : 0.3)) { stale = false; probed = time; read(document.elementFromPoint(at.x, at.y)); }
      const k = enabled ? 1 - Math.pow(0.8, gsap.ticker.deltaRatio(60)) : 1;
      lag.x += (at.x - lag.x) * k;
      lag.y += (at.y - lag.y) * k;
      ring.style.transform = disc.style.transform = `translate3d(${lag.x}px, ${lag.y}px, 0)`;
    };

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    window.addEventListener("scroll", scrolled, { passive: true });
    root.addEventListener("pointerleave", leave);
    gsap.ticker.add(tick);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("scroll", scrolled);
      root.removeEventListener("pointerleave", leave);
      gsap.ticker.remove(tick);
      delete root.dataset.pointer;
    };
  }, [cursor, enabled]);

  if (!cursor) return null;
  return (
    <div ref={ref} aria-hidden data-mode="off" className="cursor pointer-events-none fixed left-0 top-0 z-cursor">
      <div className="cursor-dot"><i /></div>
      <div className="cursor-ring"><i /></div>
      <div className="cursor-disc"><i /></div>
    </div>
  );
}

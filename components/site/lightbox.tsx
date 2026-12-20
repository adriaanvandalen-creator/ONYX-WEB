"use client";

import * as D from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, type CSSProperties } from "react";
import { useMotion } from "@/components/motion/motion-provider";
import type { GalleryShot } from "@/lib/data/public";

/** Full-screen viewer. Arrow keys move, Escape closes, focus returns to the thumbnail. */
export function Lightbox({ shots, index, onChange }: { shots: GalleryShot[]; index: number | null; onChange: (i: number | null) => void }) {
  const { lock } = useMotion();
  const open = index !== null;
  useEffect(() => { if (!open) return; lock(true); return () => lock(false); }, [open, lock]);
  const shot = open ? shots[index] : null;
  const dir = useRef(1);
  const go = (d: number) => { dir.current = d; onChange((index! + d + shots.length) % shots.length); };
  return (
    <D.Root open={open} onOpenChange={(o) => !o && onChange(null)}>
      <D.Portal>
        <D.Overlay className="overlay-in fixed inset-0 z-overlay bg-void/95" />
        {shot && (
          <D.Content aria-describedby={undefined} className="overlay-in fixed inset-0 z-overlay flex flex-col p-4 sm:p-8" onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }}>
            <div className="flex items-center justify-between gap-4 pb-4">
              <div><D.Title className="text-lg font-semibold">{shot.title}</D.Title><p className="text-sm text-muted">{shot.category}{shot.credit && `, by ${shot.credit}`}</p></div>
              <D.Close aria-label="Close" className="grid h-11 w-11 place-items-center text-text"><X className="h-6 w-6" /></D.Close>
            </div>
            <div key={shot.id} className="swap-in relative min-h-0 flex-1" style={{ "--dir": dir.current } as CSSProperties}><Image src={shot.src} alt={shot.title} fill sizes="100vw" className="object-contain" /></div>
            <div className="flex items-center justify-center gap-6 pt-4">
              <button type="button" aria-label="Previous image" onClick={() => go(-1)} className="cut press grid h-12 w-12 place-items-center"><ChevronLeft /></button>
              <span className="tabular text-sm text-muted" aria-live="polite">{index! + 1} of {shots.length}</span>
              <button type="button" aria-label="Next image" onClick={() => go(1)} className="cut press grid h-12 w-12 place-items-center"><ChevronRight /></button>
            </div>
          </D.Content>
        )}
      </D.Portal>
    </D.Root>
  );
}

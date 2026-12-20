"use client";

import Image from "next/image";
import { useState } from "react";
import { Marquee } from "@/components/motion/marquee";
import type { GalleryShot } from "@/lib/data/public";
import { Lightbox } from "./lightbox";

export function GalleryStrip({ shots }: { shots: GalleryShot[] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <Marquee seconds={80} gapClassName="gap-3 pr-3">
        {shots.map((s, i) => (
          <button key={s.id} type="button" data-cursor="View" onClick={() => setOpen(i)} aria-label={`Open ${s.title}`} className="group relative h-[clamp(190px,27vw,340px)] shrink-0 overflow-hidden bg-panel" style={{ aspectRatio: "3 / 2" }}>
            <Image src={s.src} alt={s.title} fill sizes="(max-width: 767px) 300px, 510px" className="photo object-cover" />
          </button>
        ))}
      </Marquee>
      <Lightbox shots={shots} index={open} onChange={setOpen} />
    </>
  );
}

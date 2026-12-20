"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useMotion } from "./motion-provider";

/**
 * Many gamers switch Windows animations off for speed, and browsers then ask
 * every website for less motion. The site obeys, but says so once and lets the
 * visitor choose. The answer is remembered; the footer switch changes it later.
 * On smaller screens it waits for the first scroll, so it never covers the headline.
 */
export function MotionPrompt() {
  const { undecided, setPreference } = useMotion();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    if (!undecided) return;
    const seen = () => setScrolled(true);
    window.addEventListener("scroll", seen, { passive: true, once: true });
    return () => window.removeEventListener("scroll", seen);
  }, [undecided]);
  if (!undecided) return null;
  return (
    <section aria-label="Animations" className={cn("rise cut cut-solid fixed inset-x-4 top-[calc(var(--header-h)+1rem)] z-header max-w-sm p-5 !shadow-2xl sm:left-auto sm:right-6", !scrolled && "max-xl:hidden")}>
      <p className="font-semibold text-text">Animations are off</p>
      <p className="mt-1.5 leading-relaxed text-muted">Your device asks websites for less movement, so this is the calm version of the site.</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button size="sm" onClick={() => setPreference(true)}>Turn animations on</Button>
        <Button size="sm" variant="outline" onClick={() => setPreference(false)}>Keep it calm</Button>
      </div>
    </section>
  );
}

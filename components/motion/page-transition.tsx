"use client";

import { gsap } from "gsap";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Logo } from "@/components/brand/logo";
import { FULL_SCREEN, PAGE_HEADER } from "@/lib/photo-sizes";
import { cn } from "@/lib/utils";
import { useMotion } from "./motion-provider";

// Leaving is quicker than arriving, so a click never feels held up.
const COVER = 0.4, REVEAL = 0.6;

interface Place { title: string; photo: string; position?: string; story?: boolean }

/**
 * The photo each page opens with. The curtain shows the same file at the same
 * size, so it doubles as a head start for the page behind it. Keep the pages
 * with a photo header in step with their own PageHero.
 */
const PLACES: Record<string, Place> = {
  "/": { title: "Home", photo: "cars-red-wall", position: "50% 62%" },
  "/packages": { title: "Packages", photo: "car-meet", position: "50% 62%" },
  "/features": { title: "Features", photo: "johannesburg-gold", position: "50% 40%" },
  "/join": { title: "Join the city", photo: "truck-highway", position: "50% 60%" },
  "/apply": { title: "Apply", photo: "skyline-r34" },
  "/rules": { title: "City rules", photo: "police-night", position: "50% 55%" },
  "/staff": { title: "The team", photo: "johannesburg-dawn" },
  "/news": { title: "News", photo: "car-row", position: "50% 70%" },
  "/gallery": { title: "Gallery", photo: "lions-head" },
  "/support": { title: "Support", photo: "johannesburg-street" },
  "/account": { title: "My account", photo: "garage" },
  "/signin": { title: "Sign in", photo: "mustang-rain" },
  "/terms": { title: "Terms", photo: "streetlights-fog" },
  "/privacy": { title: "Privacy", photo: "streetlights-fog" },
  "/refunds": { title: "Refunds", photo: "streetlights-fog" },
  "/cookies": { title: "Cookies", photo: "streetlights-fog" },
  "/credits": { title: "Photo credits", photo: "camps-bay" },
};

/** The address to wipe to, or null for links the browser should handle by itself. */
function destination(target: EventTarget | null) {
  const a = (target as Element | null)?.closest?.("a");
  if (!a || a.target === "_blank" || a.hasAttribute("download") || a.dataset.noTransition !== undefined) return null;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || url.pathname === location.pathname) return null;
  if (/^\/(api|dashboard|checkout|preview)\b/.test(url.pathname) || /^\/(dashboard|preview)\b/.test(location.pathname)) return null;
  return { a, url };
}

function placeFor({ a, url }: NonNullable<ReturnType<typeof destination>>): Place {
  const known = PLACES[url.pathname];
  if (known) return { ...known, photo: `/photos/${known.photo}.webp` };
  const title = (a.textContent ?? "").trim().slice(0, 90);
  // A news card hands over its own cover, which is also the photo at the top of the story.
  const src = url.pathname.startsWith("/news/") && a.closest("article")?.querySelector("img")?.currentSrc;
  const cover = src ? new URL(src, location.href).searchParams.get("url") : null;
  return { title, photo: cover ?? "/photos/johannesburg-dusk.webp", story: title.length > 16 };
}

/**
 * Wipes up over the page with the next page's opening photo and name, waits for
 * the new route, then lifts away. Intercepts ordinary same-site link clicks;
 * modified clicks, new tabs, downloads, hashes and the dashboard are left alone.
 * The photo starts loading when the pointer reaches the link.
 */
export function PageTransition() {
  const panel = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const { enabled } = useMotion();
  const covering = useRef(false);
  const [place, setPlace] = useState<Place | null>(null);
  const [loaded, setLoaded] = useState("");

  useEffect(() => {
    if (!enabled) return;
    const part = (name: string) => panel.current!.querySelectorAll(`[data-${name}]`);
    let stall = 0;

    const prepare = (e: Event) => {
      if (covering.current) return;
      const to = destination(e.target);
      if (to) setPlace((was) => { const next = placeFor(to); return was?.photo === next.photo && was.title === next.title ? was : next; });
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const to = destination(e.target);
      if (!to) return;
      e.preventDefault();
      if (covering.current) return;
      covering.current = true;
      flushSync(() => setPlace(placeFor(to)));
      const href = to.url.pathname + to.url.search + to.url.hash;
      router.prefetch(href);
      const letters = part("letter");
      gsap.killTweensOf([panel.current, ...part("photo"), ...part("bar"), ...letters]);
      gsap.set(panel.current, { display: "block" });
      const wipe = { duration: COVER, ease: "power3.inOut" };
      gsap.timeline()
        .fromTo(panel.current, { yPercent: 100 }, { yPercent: 0, ...wipe, onComplete: () => router.push(href) }, 0)
        .fromTo(part("photo"), { yPercent: -72, scale: 1.25 }, { yPercent: 0, scale: 1.08, ...wipe }, 0)
        .fromTo(letters, { yPercent: 115 }, { yPercent: 0, duration: 0.5, ease: "power3.out", stagger: { amount: 0.14 } }, 0.14)
        .fromTo(part("bar"), { scaleX: 0 }, { scaleX: 0.7, duration: 0.7, ease: "power2.out" }, 0.1)
        .to(part("bar"), { scaleX: 0.96, duration: 5, ease: "none" });
      // Never leave the curtain down if navigation stalls.
      stall = window.setTimeout(reveal, 6000);
    };
    const reveal = () => {
      if (!covering.current) return;
      covering.current = false;
      window.clearTimeout(stall);
      gsap.killTweensOf(part("bar"));
      const lift = { duration: REVEAL, ease: "power3.inOut" };
      gsap.timeline({ onComplete: () => void gsap.set(panel.current, { display: "none" }) })
        .to(part("bar"), { scaleX: 1, duration: 0.16 }, 0)
        .to(panel.current, { yPercent: -100, ...lift }, 0.06)
        .to(part("photo"), { yPercent: 72, ...lift }, 0.06);
    };
    document.addEventListener("pointerover", prepare, { passive: true });
    document.addEventListener("focusin", prepare);
    document.addEventListener("click", onClick, true);
    document.addEventListener("onyx:route-ready", reveal);
    return () => {
      window.clearTimeout(stall);
      document.removeEventListener("pointerover", prepare);
      document.removeEventListener("focusin", prepare);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("onyx:route-ready", reveal);
    };
  }, [enabled, router]);

  useEffect(() => {
    const id = window.setTimeout(() => document.dispatchEvent(new Event("onyx:route-ready")), 80);
    return () => window.clearTimeout(id);
  }, [pathname]);

  const units = place ? (place.story ? place.title.split(/\s+/) : [...place.title]) : [];
  return (
    <div ref={panel} aria-hidden className="fixed inset-0 z-transition hidden overflow-hidden bg-void">
      <div data-photo="" className="absolute inset-0">
        {place && <Image key={place.photo} src={place.photo} alt="" fill loading="eager" sizes={place.photo.endsWith("/cars-red-wall.webp") ? FULL_SCREEN : PAGE_HEADER} onLoad={() => setLoaded(place.photo)} className={cn("object-cover transition-opacity duration-200", loaded !== place.photo && "opacity-0")} style={{ objectPosition: place.position }} />}
        <div className="absolute inset-0 bg-[linear-gradient(rgb(var(--onyx-void-rgb)/0.5),transparent_30%,rgb(var(--onyx-void-rgb)/0.35)_58%,rgb(var(--onyx-void-rgb)/0.92))]" />
      </div>
      <div className="container relative flex h-full flex-col justify-between pb-10 md:pb-14">
        <div className="flex h-[var(--header-h)] items-center"><Logo className="h-16" /></div>
        <div>
          <p className={cn("flex flex-wrap text-chrome-1", place?.story ? "max-w-[20ch] gap-x-[0.26em] text-[clamp(2.4rem,5.6vw,4.6rem)] font-bold leading-[1.08]" : "display text-[clamp(4rem,13vw,12rem)] leading-[0.98]")}>
            {units.map((u, i) => <span key={i} className="overflow-clip [overflow-clip-margin:0.04em]"><span data-letter="" className="inline-block whitespace-pre">{u}</span></span>)}
          </p>
          <div className="mt-6 h-[3px] bg-chrome-1/25 md:mt-8"><div data-bar="" className="h-full origin-left bg-chrome-1" /></div>
        </div>
      </div>
    </div>
  );
}

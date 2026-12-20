"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { PublicPackage } from "@/lib/data/public";
import { INTERVAL_LABEL, formatZAR } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PackageRow } from "./package-row";

/**
 * The tiers as rows. With a mouse a row goes straight to checkout. On a phone a
 * tap selects it and a bar at the bottom carries the choice to checkout.
 */
export function PackagePicker({ packages }: { packages: PublicPackage[] }) {
  const open = packages.filter((p) => !p.soldOut);
  const [picked, setPicked] = useState(open.find((p) => p.featured)?.slug ?? open[0]?.slug ?? "");
  const [bar, setBar] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const current = packages.find((p) => p.slug === picked);

  useEffect(() => {
    const fromHash = () => { const slug = location.hash.slice(1); if (packages.some((p) => p.slug === slug && !p.soldOut)) setPicked(slug); };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    const io = new IntersectionObserver(([e]) => setBar(e.isIntersecting || e.boundingClientRect.top < 0), { rootMargin: "0px 0px -35% 0px" });
    if (list.current) io.observe(list.current);
    return () => { window.removeEventListener("hashchange", fromHash); io.disconnect(); };
  }, [packages]);

  return (
    <>
      <div ref={list} className="grid gap-4">
        {packages.map((p) => (
          <div key={p.id} id={p.slug} className="scroll-mt-28">
            <PackageRow
              pkg={p}
              selected={p.slug === picked}
              action={`Choose ${p.name}`}
              className="lg:data-[selected]:[--cut-line:rgb(var(--onyx-chrome-1-rgb)/0.12)]"
              overlay={p.soldOut ? undefined : (
                <>
                  <Link href={`/checkout/${p.slug}`} aria-label={`Choose ${p.name}, ${formatZAR(p.priceCents)} ${INTERVAL_LABEL[p.interval]}`} className="absolute inset-0 z-10 hidden lg:block" />
                  <button type="button" aria-pressed={p.slug === picked} aria-label={`Select ${p.name}, ${formatZAR(p.priceCents)} ${INTERVAL_LABEL[p.interval]}`} onClick={() => setPicked(p.slug)} className="absolute inset-0 z-10 lg:hidden" />
                </>
              )}
            />
          </div>
        ))}
      </div>
      {current && (
        <div className={cn("fixed inset-x-0 bottom-0 z-40 border-t bg-panel pb-[env(safe-area-inset-bottom)] transition-transform duration-300 ease-enter lg:hidden", bar ? "translate-y-0" : "pointer-events-none translate-y-full")} inert={!bar}>
          <div className="container flex items-center justify-between gap-4 py-3">
            <p className="min-w-0" aria-live="polite">
              <span className="block truncate text-lg font-semibold text-text">{current.name}</span>
              <span className="tabular block text-muted">{formatZAR(current.priceCents)} {INTERVAL_LABEL[current.interval]}</span>
            </p>
            <Button asChild><Link href={`/checkout/${current.slug}`}>Continue</Link></Button>
          </div>
        </div>
      )}
    </>
  );
}

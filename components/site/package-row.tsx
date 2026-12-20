import { Crown } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";
import { Drift } from "@/components/motion/scroll-fx";
import { Badge } from "@/components/ui/badge";
import type { PublicPackage } from "@/lib/data/public";
import { INTERVAL_LABEL, formatZAR } from "@/lib/format";
import { cn } from "@/lib/utils";

type RowData = Pick<PublicPackage, "name" | "subtitle" | "entitlementText" | "priceCents" | "interval" | "crownStyle" | "badgeText" | "soldOut" | "accentColor" | "image">;

const METAL = { SILVER: "text-chrome-3", PLATINUM: "text-chrome-1", GOLD: "text-gold" };

/** One tier as a listing: photograph, name, what you get, price. Presentational, so the dashboard reuses it as its live preview. */
export function PackageRow({ pkg, overlay, selected, action, className }: { pkg: RowData; overlay?: ReactNode; selected?: boolean; action?: string; className?: string }) {
  return (
    <article
      data-selected={selected || undefined}
      className={cn("cut group relative grid overflow-hidden transition-colors duration-micro hover:[--cut-fill:var(--onyx-panel)] data-[selected]:[--cut-line:var(--onyx-violet)] sm:grid-cols-[240px_1fr] lg:grid-cols-[320px_minmax(0,1fr)_minmax(0,1fr)_220px] lg:items-stretch", className)}
    >
      <div className="relative m-px aspect-[16/9] overflow-hidden bg-panel sm:row-span-3 sm:aspect-auto lg:row-span-1">
        {pkg.image && <Drift><Image src={pkg.image} alt="" fill sizes="(max-width: 640px) 100vw, 400px" className="photo object-cover" /></Drift>}
      </div>
      <div className="flex flex-col justify-center px-6 pt-6 lg:py-9 lg:pl-9">
        <h3 className="flex items-center gap-3">
          <span className="display text-[2.6rem] text-chrome-1 lg:text-[3.1rem]">{pkg.name}</span>
          <Crown aria-hidden className={cn("h-6 w-6", METAL[pkg.crownStyle])} style={pkg.accentColor ? { color: pkg.accentColor } : undefined} />
        </h3>
        <p className="mt-1 text-muted">{pkg.subtitle}</p>
      </div>
      <p className="flex items-center px-6 pt-4 text-[1.15rem] font-medium leading-snug text-text lg:py-9"><span>{pkg.entitlementText.split(/(walk-in mlo)/i).map((part, i) => (i % 2 ? <span key={i} className="whitespace-nowrap">{part}</span> : part))}</span></p>
      <div className="flex items-end justify-between gap-4 p-6 lg:flex-col lg:items-start lg:justify-center lg:border-l lg:py-9">
        <div>
          <p className="tabular text-[2rem] font-bold leading-none text-chrome-1">{formatZAR(pkg.priceCents)}</p>
          <p className="mt-1.5 text-muted">{INTERVAL_LABEL[pkg.interval]}</p>
        </div>
        {pkg.soldOut ? <Badge tone="danger">Sold out</Badge> : action && <span className="font-semibold text-text underline decoration-chrome-1/35 underline-offset-[6px] group-hover:decoration-chrome-1">{selected ? <><span className="lg:hidden">Selected</span><span className="hidden lg:inline">{action}</span></> : action}</span>}
      </div>
      {pkg.badgeText && <span className="absolute left-px top-px bg-gold px-3 py-1 text-sm font-semibold text-void">{pkg.badgeText}</span>}
      {overlay}
    </article>
  );
}

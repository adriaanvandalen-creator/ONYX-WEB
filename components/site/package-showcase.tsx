import Image from "next/image";
import Link from "next/link";
import { HorizontalScroll } from "@/components/motion/horizontal-scroll";
import { Drift } from "@/components/motion/scroll-fx";
import { SectionHeading } from "@/components/brand/heading";
import { Button } from "@/components/ui/button";
import type { GalleryShot, PublicPackage } from "@/lib/data/public";
import { Icon } from "./icons";

/**
 * What each tier looks like in the city. The pictures come from the gallery:
 * houses and interiors for tiers with a walk-in MLO, cars for the rest. Each
 * picture is used once and falls back to the package's own photo.
 */
export function pickShowcaseShots(packages: PublicPackage[], gallery: GalleryShot[], avoid: string[]) {
  const used = new Set(avoid);
  return packages.map((p) => {
    const wanted = p.walkInMlo ? ["Interiors", "Houses"] : ["Cars"];
    const shot = gallery.find((g) => wanted.includes(g.category) && !used.has(g.src));
    if (shot) used.add(shot.src);
    return shot?.src ?? p.image;
  });
}

export function PackageShowcase({ packages, shots }: { packages: PublicPackage[]; shots: (string | null)[] }) {
  return (
    <HorizontalScroll
      label="What each package includes"
      emphasis
      rail={packages.map((p) => p.name)}
      header={<SectionHeading title="What you get every month" />}
      itemClassName="w-[min(86vw,900px)]"
      items={packages.map((p, i) => (
        <article key={p.id} className="cut grid overflow-hidden md:h-[min(56svh,500px)] md:grid-cols-[1.15fr_1fr]">
          <div className="relative m-px aspect-[16/10] overflow-hidden bg-panel md:aspect-auto">{shots[i] && <Drift><Image src={shots[i]!} alt="" fill sizes="(max-width: 768px) 100vw, 600px" className="object-cover" /></Drift>}</div>
          <div className="flex min-h-0 flex-col p-6 md:p-8">
            <h3 className="display text-[2.4rem] text-chrome-1">{p.name}</h3>
            <ul className="mt-5 grid gap-2.5 text-text">
              {p.carsPerMonth > 0 && <li className="flex gap-3 font-semibold"><Icon name="car" className="mt-0.5 h-5 w-5 shrink-0 text-muted" />{p.carsPerMonth} {p.carsPerMonth === 1 ? "car request" : "car requests"} a month</li>}
              {p.walkInMlo && <li className="flex gap-3 font-semibold"><Icon name="home" className="mt-0.5 h-5 w-5 shrink-0 text-muted" />Your own walk-in MLO</li>}
              {p.perks.filter((k) => !/walk-in mlo/i.test(k.label)).slice(0, p.walkInMlo ? 4 : 5).map((k) => <li key={k.label} className="flex gap-3 text-text/85"><Icon name={k.icon} className="mt-0.5 h-5 w-5 shrink-0 text-muted" />{k.label}</li>)}
            </ul>
            <div className="mt-6 md:mt-auto md:pt-4">{p.soldOut ? <p className="font-semibold text-muted">Sold out for now</p> : <Button asChild><Link href={`/checkout/${p.slug}`}>Choose {p.name}</Link></Button>}</div>
          </div>
        </article>
      ))}
    />
  );
}

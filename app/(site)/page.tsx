import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SectionHeading } from "@/components/brand/heading";
import { HorizontalScroll } from "@/components/motion/horizontal-scroll";
import { Drift, SlideIn } from "@/components/motion/scroll-fx";
import { FeatureCard } from "@/components/site/feature-card";
import { GalleryStrip } from "@/components/site/gallery-strip";
import { Hero } from "@/components/site/hero";
import { LiveBand } from "@/components/site/live-band";
import { PackageRow } from "@/components/site/package-row";
import { PostCard } from "@/components/site/post-card";
import { Button } from "@/components/ui/button";
import { getFeatures, getGallery, getLatestPosts, getPackages } from "@/lib/data/public";
import { getSettings } from "@/lib/settings";
import { FULL_SCREEN } from "@/lib/photo-sizes";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const [settings, packages, features, posts, gallery] = await Promise.all([getSettings(), getPackages(), getFeatures(), getLatestPosts(3), getGallery()]);
  const { general, discord, highlights: h } = settings;
  const highlights = [[h.word1, h.line1], [h.word2, h.line2], [h.word3, h.line3], [h.word4, h.line4]].filter(([word]) => word);
  // A photograph appears once on the page, so the strip skips everything shown above it.
  const shown = new Set(["/photos/cars-red-wall.webp", "/photos/johannesburg-dusk.webp", "/photos/house-pool-dusk.webp", "/photos/car-row.webp", ...features.map((f) => f.image), ...packages.map((p) => p.image), ...posts.map((p) => p.cover)]);
  const strip = gallery.filter((g) => !shown.has(g.src)).slice(0, 12);
  const [lead, ...others] = posts;
  return (
    <>
      <Hero headline={general.heroHeadline} subline={general.heroSubline} fact={general.heroFact} introTitle={general.introTitle} introBody={general.introBody} />
      <LiveBand />

      {features.length > 0 && (
        <HorizontalScroll
          label="City features"
          counter
          className="mt-16"
          header={<SectionHeading title="Life in the city" />}
          items={features.map((f) => <FeatureCard key={f.id} feature={f} />)}
          itemClassName="w-[min(84vw,580px)]"
        />
      )}

      {highlights.length > 0 && (
        <section aria-label="What makes the city" className="relative mt-24 flex min-h-[78svh] items-end overflow-hidden">
          <Drift zoom={1.5} shift={9}><Image src="/photos/house-pool-dusk.webp" alt="Modern house with a lit pool at dusk" fill sizes={FULL_SCREEN} className="object-cover" /></Drift>
          <div aria-hidden className="absolute inset-0 bg-[linear-gradient(transparent_8%,rgb(var(--onyx-void-rgb)/0.74)_45%,rgb(var(--onyx-void-rgb)/0.95))] lg:bg-[linear-gradient(transparent_40%,rgb(var(--onyx-void-rgb)/0.92))]" />
          <ul className="container relative grid grid-cols-2 gap-x-6 gap-y-8 pb-12 pt-64 lg:grid-cols-4">
            {highlights.map(([word, line], i) => (
              <li key={word}><SlideIn from={i < highlights.length / 2 ? "left" : "right"}>
                <p className="display text-[clamp(2.2rem,5.6vw,4.6rem)] text-chrome-1">{word}</p>
                {line && <p className="mt-2 max-w-[26ch] text-[1.1rem] leading-snug text-text">{line}</p>}
              </SlideIn></li>
            ))}
          </ul>
        </section>
      )}

      {packages.length > 0 && (
        <section className="overflow-x-clip py-24 lg:py-32"><div className="container">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading title="Onyx Royalty Packages" intro="Every subscription goes back into the city. Pick a tier and your perks start within a minute." />
            <Link href="/packages" className="text-link">Compare packages</Link>
          </div>
          <div className="mt-12 grid gap-4">
            {packages.map((p, i) => (
              <SlideIn key={p.id} from={i % 2 ? "right" : "left"}><PackageRow pkg={p} action="See what you get" overlay={<Link href={`/packages#${p.slug}`} aria-label={`${p.name}: see what you get`} className="absolute inset-0 z-10" />} /></SlideIn>
            ))}
          </div>
        </div></section>
      )}

      {posts.length > 0 && (
        <section className="overflow-x-clip pb-24"><div className="container">
          <div className="flex flex-wrap items-end justify-between gap-6"><SectionHeading title="Latest news" /><Link href="/news" className="text-link">All news</Link></div>
          <div className="mt-10 grid gap-x-10 gap-y-12 lg:grid-cols-[1.75fr_1fr]">
            <SlideIn><PostCard post={lead} lead /></SlideIn>
            {others.length > 0 && <div className="grid content-between gap-10 sm:grid-cols-2 lg:grid-cols-1">{others.map((p) => <SlideIn key={p.id} from="right"><PostCard post={p} /></SlideIn>)}</div>}
          </div>
        </div></section>
      )}

      {strip.length > 3 && (
        <section className="pb-24">
          <div className="container mb-8 flex flex-wrap items-end justify-between gap-6"><SectionHeading title="Gallery" /><Link href="/gallery" className="text-link">See every photo</Link></div>
          <GalleryStrip shots={strip} />
        </section>
      )}

      <section className="grid border-t lg:grid-cols-[1.35fr_1fr]">
        <div className="relative min-h-[46vw] overflow-hidden lg:min-h-[560px]"><Drift zoom={1.45} shift={9}><Image src="/photos/car-row.webp" alt="Row of cars under a canopy at night" fill sizes="(max-width: 1024px) 100vw, 70vw" className="object-cover object-[60%_70%]" /></Drift></div>
        <div className="flex flex-col justify-center px-5 py-16 md:px-12 lg:px-16">
          <SectionHeading title="Come say howzit" />
          <p className="mt-5 max-w-[44ch] text-[1.1rem] leading-relaxed text-text/80">
            Discord is where meets get planned, crews find members and staff answer questions.
          </p>
          <div className="mt-8">{discord.inviteUrl ? <Button asChild size="lg"><a href={discord.inviteUrl} target="_blank" rel="noreferrer">Join our Discord</a></Button> : <Button asChild size="lg"><Link href="/join">How to join</Link></Button>}</div>
        </div>
      </section>
    </>
  );
}

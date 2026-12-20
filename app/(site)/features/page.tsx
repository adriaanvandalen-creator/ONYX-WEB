import Link from "next/link";
import { PageHero, SectionHeading } from "@/components/brand/heading";
import { GalleryStrip } from "@/components/site/gallery-strip";
import { FeatureMosaic, PhotoChapters } from "@/components/site/photo-chapters";
import { EmptyState } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { getFeatures, getGallery } from "@/lib/data/public";
import { pageMeta } from "@/lib/seo";

export const generateMetadata = () => pageMeta({ title: "Features", description: "Custom MLOs, police and EMS, gangs, legal jobs, houses, player-picked cars and braai nights. See what you can do in ONYX RP.", path: "/features" });

export default async function FeaturesPage() {
  const [features, gallery] = await Promise.all([getFeatures(), getGallery()]);
  const used = new Set([...features.map((f) => f.image), "/photos/johannesburg-gold.webp"]);
  const strip = gallery.filter((g) => !used.has(g.src));
  return (
    <>
      <PageHero title="What is in the city" intro="Work, crime, cars, houses and everything between. Every place you see can be walked into." image="/photos/johannesburg-gold.webp" position="50% 40%" />
      {features.length === 0 && <section className="container py-20"><EmptyState title="Nothing listed yet">The team is still writing this page.</EmptyState></section>}
      {features.length > 0 && <section aria-label="Main features" className="py-14 lg:py-10"><PhotoChapters items={features.slice(0, 4)} /></section>}
      {features.length > 4 && <section aria-label="More features" className="py-16 lg:py-24"><FeatureMosaic items={features.slice(4)} /></section>}
      {strip.length > 3 && (
        <section className="pb-24">
          <div className="container mb-8 flex flex-wrap items-end justify-between gap-6"><SectionHeading title="Around the city" /><Link href="/gallery" className="text-link">Open the gallery</Link></div>
          <GalleryStrip shots={strip.slice(0, 10)} />
        </section>
      )}
      <section className="border-t">
        <div className="container flex flex-wrap items-center justify-between gap-8 py-16">
          <SectionHeading size="md" title="See it for yourself" intro="Six steps from installing FiveM to walking out of the airport." />
          <Button asChild size="lg"><Link href="/join">How to join</Link></Button>
        </div>
      </section>
    </>
  );
}

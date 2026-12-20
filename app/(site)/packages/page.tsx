import { PageHero, SectionHeading } from "@/components/brand/heading";
import { Marquee } from "@/components/motion/marquee";
import { CompareTable } from "@/components/site/compare-table";
import { FaqList } from "@/components/site/faq-list";
import { JsonLd, faqLd, productLd } from "@/components/site/json-ld";
import { PackagePicker } from "@/components/site/package-picker";
import { PackageShowcase, pickShowcaseShots } from "@/components/site/package-showcase";
import { EmptyState } from "@/components/ui/misc";
import Link from "next/link";
import { getFaqs, getGallery, getPackages } from "@/lib/data/public";
import { pageMeta } from "@/lib/seo";

export const generateMetadata = () => pageMeta({ title: "Packages", description: "Support ONYX RP with a monthly package. Request cars for the city and get your own walk-in MLO. Prices in Rand, cancel any time.", path: "/packages" });

const STRIP = ["Exclusive perks", "VIP cars", "Walk-in MLO access", "And much more"];

export default async function PackagesPage() {
  const [packages, faqs, gallery] = await Promise.all([getPackages(), getFaqs("packages"), getGallery()]);
  const shots = pickShowcaseShots(packages, gallery, ["/photos/car-meet.webp", ...packages.map((p) => p.image ?? "")]);
  return (
    <>
      <PageHero title="Onyx Royalty Packages" intro="Support the city every month and request cars of your own. Cancel whenever you like." image="/photos/car-meet.webp" position="50% 62%" />
      {packages.length ? (
        <>
          <section aria-labelledby="choose-title" className="container py-12 lg:py-16"><h2 id="choose-title" className="sr-only">Choose a package</h2><PackagePicker packages={packages} /></section>
          <section aria-label="Included with a package" className="border-y py-5">
            <Marquee seconds={42} gapClassName="gap-12 pr-12">{[...STRIP, ...STRIP].map((s, i) => <span key={i} aria-hidden={i >= STRIP.length} className="display whitespace-nowrap text-[clamp(1.5rem,3vw,2.4rem)] text-text/85">{s}</span>)}</Marquee>
          </section>
          <PackageShowcase packages={packages} shots={shots} />
          <section className="container py-20 lg:py-28">
            <SectionHeading title="Compare packages" />
            <div className="mt-10"><CompareTable packages={packages} /></div>
          </section>
        </>
      ) : <section className="container py-20"><EmptyState title="No packages on sale right now">The owners are busy with the store. Check back soon, or ask in our Discord.</EmptyState></section>}
      {faqs.length > 0 && (
        <section className="container grid gap-x-16 gap-y-8 pb-28 lg:grid-cols-[1fr_1.7fr]">
          <div><SectionHeading size="md" title="Good to know" /><p className="mt-4 text-text/80">Still not sure? <Link href="/support" className="text-link">Ask our team</Link></p></div>
          <FaqList faqs={faqs} />
          <JsonLd data={faqLd(faqs)} />
        </section>
      )}
      {packages.map((p) => <JsonLd key={p.id} data={productLd(p)} />)}
    </>
  );
}

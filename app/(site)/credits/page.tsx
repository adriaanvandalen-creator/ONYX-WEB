import Image from "next/image";
import { SectionHeading } from "@/components/brand/heading";
import { PHOTO_CREDITS } from "@/lib/photo-credits";
import { pageMeta } from "@/lib/seo";

export const generateMetadata = () => pageMeta({ title: "Photo credits", description: "The photographers whose work appears on the ONYX RP website.", path: "/credits" });

export default function CreditsPage() {
  return (
    <div className="container pb-28 pt-[calc(var(--header-h)+3rem)]">
      <SectionHeading as="h1" auto size="lg" title="Photo credits" intro="These photographers share their work on Unsplash. Thank you to each of them." />
      <ul className="mt-12 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
        {PHOTO_CREDITS.map((p) => (
          <li key={p.file} className="flex items-center gap-4 border-t pt-6">
            <span className="relative block h-16 w-24 shrink-0 overflow-hidden bg-panel"><Image src={`/photos/${p.file}.webp`} alt="" fill sizes="96px" className="object-cover" /></span>
            <span className="min-w-0"><a href={p.url} target="_blank" rel="noreferrer" className="text-link">{p.by}</a><span className="mt-0.5 block text-sm leading-snug text-muted">{p.shows}</span></span>
          </li>
        ))}
      </ul>
    </div>
  );
}

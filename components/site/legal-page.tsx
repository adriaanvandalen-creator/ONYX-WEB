import type { ReactNode } from "react";
import { SectionHeading } from "@/components/brand/heading";
import { slugify } from "@/lib/utils";

/** Long-form policy layout: contents on the left, plain reading column on the right. */
export function LegalPage({ title, intro, updated, sections }: { title: string; intro: string; updated: string; sections: [string, ReactNode][] }) {
  return (
    <div className="container pb-28 pt-[calc(var(--header-h)+3rem)]">
      <SectionHeading as="h1" auto size="lg" title={title} intro={intro} />
      <p className="mt-4 text-muted">Last updated {updated}</p>
      <div className="mt-12 grid gap-x-16 gap-y-10 border-t pt-10 lg:grid-cols-[260px_minmax(0,72ch)]">
        <nav aria-label="On this page" className="lg:sticky lg:top-32 lg:self-start"><ol className="grid gap-2.5">{sections.map(([h]) => <li key={h}><a href={`#${slugify(h)}`} className="text-muted transition-colors duration-micro hover:text-text">{h}</a></li>)}</ol></nav>
        <div className="prose prose-onyx max-w-none">
          {sections.map(([h, body]) => <section key={h} id={slugify(h)} className="scroll-mt-28 [&:first-child>h2]:mt-0"><h2>{h}</h2>{body}</section>)}
        </div>
      </div>
    </div>
  );
}

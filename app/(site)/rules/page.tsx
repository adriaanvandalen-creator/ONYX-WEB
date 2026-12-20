import { PageHero } from "@/components/brand/heading";
import { AgeNotice } from "@/components/site/age";
import { RulesBrowser } from "@/components/site/rules-browser";
import { EmptyState } from "@/components/ui/misc";
import { getRules } from "@/lib/data/public";
import { MIN_AGE } from "@/lib/age";
import { formatDate } from "@/lib/format";
import { pageMeta } from "@/lib/seo";

export const generateMetadata = () => pageMeta({ title: "Rules", description: `The rules of ONYX RP, an ${MIN_AGE}+ server: roleplay, scenes, crime and heists, gangs, emergency services, businesses and safe zones.`, path: "/rules" });

export default async function RulesPage() {
  const { categories, updatedAt } = await getRules();
  return (
    <>
      <PageHero title="City rules" intro="Read these before you apply. The whitelist questions come from this page." image="/photos/police-night.webp" position="50% 55%">
        <AgeNotice className="mt-7" />
        {updatedAt && <p className="mt-5 text-muted">Last updated: <time dateTime={updatedAt}>{formatDate(updatedAt)}</time> (SAST)</p>}
      </PageHero>
      {categories.length ? <RulesBrowser categories={categories} /> : <section className="container py-20"><EmptyState title="The rules are being rewritten">Ask staff on Discord until they are back.</EmptyState></section>}
    </>
  );
}

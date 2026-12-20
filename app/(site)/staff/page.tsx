import Link from "next/link";
import { PageHero, SectionHeading } from "@/components/brand/heading";
import { HorizontalScroll } from "@/components/motion/horizontal-scroll";
import { StaffCard } from "@/components/site/staff-card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { getStaff } from "@/lib/data/public";
import { pageMeta } from "@/lib/seo";

export const generateMetadata = () => pageMeta({ title: "Staff", description: "Meet the owners and staff who run ONYX RP.", path: "/staff" });

const TITLES = { OWNER: "Owners", ADMIN: "Admins", MODERATOR: "Moderators", SUPPORT: "Support" };

export default async function StaffPage() {
  const tiers = await getStaff();
  return (
    <>
      <PageHero title="Who runs the city" intro="The Botha family owns and builds ONYX RP, with a team of volunteers keeping it running." image="/photos/johannesburg-dawn.webp" position="50% 50%" />
      {tiers.length === 0 && <section className="container py-20"><EmptyState title="The team list is on its way">Open a ticket if you need someone now.</EmptyState></section>}
      {tiers.map(({ tier, members }) => (
        <HorizontalScroll key={tier} pin={false} label={TITLES[tier]} header={<SectionHeading size="md" title={TITLES[tier]} />} items={members.map((m) => <StaffCard key={m.id} member={m} lead={tier === "OWNER"} />)} />
      ))}
      <section className="border-t">
        <div className="container flex flex-wrap items-center justify-between gap-8 py-16">
          <SectionHeading size="md" title="Need a hand?" intro="Tickets reach the whole team, so you get an answer sooner than with a DM." />
          <Button asChild size="lg"><Link href="/support">Open a ticket</Link></Button>
        </div>
      </section>
    </>
  );
}

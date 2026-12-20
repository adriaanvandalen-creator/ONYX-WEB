import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SectionHeading } from "@/components/brand/heading";
import { FlagZA, Logo } from "@/components/brand/logo";
import { HorizontalScroll } from "@/components/motion/horizontal-scroll";
import { CompareTable } from "@/components/site/compare-table";
import { FeatureCard } from "@/components/site/feature-card";
import { PackageRow } from "@/components/site/package-row";
import { PostCard } from "@/components/site/post-card";
import { Share } from "@/components/site/share";
import { StaffCard } from "@/components/site/staff-card";
import { StatusPill } from "@/components/site/status-pill";
import { ButtonDemo, FormDemo, MotionDemo, OverlayDemo, TabsDemo } from "@/components/styleguide/demos";
import { Badge, StatusBadge, type Tone } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { RingMeter } from "@/components/ui/meter";
import { EmptyState, Notice, Skeleton } from "@/components/ui/misc";
import { getFeatures, getLatestPosts, getPackages, getStaff } from "@/lib/data/public";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Styleguide | ONYX RP", robots: { index: false, follow: false } };

const COLOURS = [["void", "Page"], ["black", "Panels"], ["panel", "Raised"], ["purple", "Main buttons"], ["violet", "Focus and selected"], ["gold", "Top package, warnings"], ["success", "Good"], ["danger", "Bad"], ["text", "Text"], ["muted", "Quiet text"], ["chrome-1", "Headings"], ["chrome-3", "Lines"]];
const CHART = ["chart-1", "chart-2", "chart-3", "chart-4", "chart-rest"];
const Section = ({ title, children }: { title: string; children: ReactNode }) => <section className="border-t py-12"><h2 className="mb-7 text-2xl font-semibold">{title}</h2>{children}</section>;

/** Every UI and brand component on one page, with the site's own content in the cards. */
export default async function StyleguidePage() {
  const [packages, features, staff, posts] = await Promise.all([getPackages(), getFeatures(), getStaff(), getLatestPosts(2)]);
  return (
    <main className="container pb-24 pt-14">
      <div className="mb-12 flex flex-wrap items-center gap-6"><Logo className="h-20" priority /><FlagZA className="h-6" /><StatusPill /></div>
      <SectionHeading as="h1" size="xl" auto title="Styleguide" intro="The building blocks of this website. Colours come from the tokens in app/globals.css." />
      <div className="mt-12">
        <Section title="Colours">
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">{COLOURS.map(([token, use]) => <li key={token}><span className="block h-20 border" style={{ background: `var(--onyx-${token})` }} /><p className="mt-2 font-medium">{token}</p><p className="text-sm text-muted">{use}</p></li>)}</ul>
          <p className="mb-3 mt-9 text-muted">Charts, in this order. Every pair stays apart for colour-blind people.</p>
          <ul className="flex flex-wrap gap-4">{CHART.map((c) => <li key={c} className="w-28"><span className="block h-10" style={{ background: `var(--${c})` }} /><p className="mt-1.5 text-sm">{c}</p></li>)}</ul>
        </Section>
        <Section title="Type">
          <div className="grid gap-7"><p className="display text-7xl text-chrome-1">Display, Anton</p><SectionHeading size="md" title="Section heading" intro="With one line of introduction in Barlow." /><p className="max-w-[65ch] text-[1.1rem] leading-relaxed">Body text in Barlow. It was drawn from highway signs and number plates. <a href="#type" className="text-link">Links are underlined</a>, and prices line up because the digits share one width: <span className="tabular">R250.00, R1 180.50</span>.</p></div>
        </Section>
        <Section title="Buttons"><ButtonDemo /></Section>
        <Section title="Forms"><FormDemo /></Section>
        <Section title="Badges">
          <div className="flex flex-wrap gap-3">{(["violet", "magenta", "gold", "success", "danger", "muted"] as Tone[]).map((t) => <Badge key={t} tone={t}>{t}</Badge>)}</div>
          <div className="mt-4 flex flex-wrap gap-3">{["ACTIVE", "PENDING", "CHANGES_REQUESTED", "PAST_DUE", "CANCELLED", "FAILED"].map((s) => <StatusBadge key={s} status={s} />)}</div>
        </Section>
        <Section title="Messages and empty states">
          <div className="grid gap-4 md:grid-cols-2"><Notice title="Good to know">Car requests reset every month.</Notice><Notice tone="gold" title="Payment due">We will try your card again tomorrow.</Notice><Notice tone="success">Your account is linked.</Notice><Notice tone="danger">The card was declined.</Notice></div>
          <div className="mt-6 grid gap-6 md:grid-cols-2"><EmptyState title="No tickets yet">Open one and the team answers here.</EmptyState><div className="grid content-start gap-3"><Skeleton className="h-8 w-2/3" /><Skeleton className="h-4" /><Skeleton className="h-4 w-5/6" /></div></div>
        </Section>
        <Section title="Dialogs, menus and messages"><OverlayDemo /></Section>
        <Section title="Tabs and questions"><TabsDemo /></Section>
        <Section title="Panels and meter"><div className="grid items-center gap-6 md:grid-cols-3"><Card><CardTitle>Panel</CardTitle><CardDescription>For grouped information.</CardDescription></Card><Card gold><CardTitle>Gold panel</CardTitle><CardDescription>Only for the top package.</CardDescription></Card><RingMeter value={1} max={2} label="car requests used" /></div></Section>
        <Section title="Motion"><MotionDemo /></Section>
        <Section title="Package rows"><div className="grid gap-4">{packages.slice(0, 2).map((p) => <PackageRow key={p.id} pkg={p} action="Subscribe" />)}</div><div className="mt-12"><CompareTable packages={packages} /></div></Section>
        <Section title="Feature, staff and news cards">
          <div className="grid gap-10 md:grid-cols-2">{features.slice(0, 2).map((f) => <FeatureCard key={f.id} feature={f} />)}</div>
          <HorizontalScroll pin={false} label="Staff" className="mt-14" header={<h3 className="text-xl font-semibold">Staff</h3>} items={staff.flatMap((t) => t.members).map((m) => <StaffCard key={m.id} member={m} />)} />
          <div className="mt-14 grid gap-10 md:grid-cols-2">{posts.map((p) => <PostCard key={p.id} post={p} />)}</div>
          <div className="mt-10"><Share title="ONYX RP" url={env.APP_URL} /></div>
        </Section>
      </div>
    </main>
  );
}

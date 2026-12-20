import type { Metadata } from "next";
import Link from "next/link";
import { ApplicationsTab, BillingTab, CarsTab, ConnectionsTab, OverviewTab, SettingsTab } from "@/components/account/tabs";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "My account", robots: { index: false } };

const TABS = { overview: ["Overview", OverviewTab], cars: ["Car requests", CarsTab], billing: ["Billing", BillingTab], connections: ["Connections", ConnectionsTab], applications: ["Applications", ApplicationsTab], settings: ["Settings", SettingsTab] } as const;
type Tab = keyof typeof TABS;

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab: raw } = await searchParams;
  const tab: Tab = raw && raw in TABS ? (raw as Tab) : "overview";
  const user = await requireUser(`/account${tab === "overview" ? "" : `?tab=${tab}`}`);
  const Current = TABS[tab][1];
  return (
    <div className="container pb-28 pt-[calc(var(--header-h)+2.5rem)]">
      <p className="text-muted">Signed in as {user.discordTag ?? user.email}</p>
      <h1 className="mt-1 text-[clamp(2rem,4vw,3rem)] font-bold leading-tight">{user.name ?? "My account"}</h1>
      <nav aria-label="Account" className="no-scrollbar -mx-5 mt-7 flex gap-1 overflow-x-auto border-b px-5 sm:mx-0 sm:px-0">
        {(Object.keys(TABS) as Tab[]).map((k) => (
          <Link key={k} href={k === "overview" ? "/account" : `/account?tab=${k}`} data-no-transition scroll={false} aria-current={k === tab ? "page" : undefined} className="relative whitespace-nowrap px-4 py-3 font-semibold text-muted transition-colors duration-micro after:absolute after:inset-x-4 after:-bottom-px after:h-0.5 after:bg-chrome-1 after:opacity-0 hover:text-text aria-[current]:text-text aria-[current]:after:opacity-100">{TABS[k][0]}</Link>
        ))}
      </nav>
      <div key={tab} className="pt-10"><Current user={user} /></div>
    </div>
  );
}

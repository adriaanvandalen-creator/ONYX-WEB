import { notFound } from "next/navigation";
import { ApplicationsTab, BillingTab, CarsTab, ConnectionsTab, OverviewTab, SettingsTab } from "@/components/account/tabs";
import { LinkTabs, PageHead } from "@/components/dashboard/ui";
import { Notice } from "@/components/ui/misc";
import { audit } from "@/lib/audit";
import { userName } from "@/lib/dashboard/tables";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/session";

export const metadata = { title: "Player's account" };
const TABS = { overview: ["Overview", OverviewTab], cars: ["Car requests", CarsTab], billing: ["Billing", BillingTab], connections: ["Connections", ConnectionsTab], applications: ["Applications", ApplicationsTab], settings: ["Settings", SettingsTab] } as const;
type Tab = keyof typeof TABS;

/** Shows what a player sees. `inert` switches off every button and link, so nothing can be changed from here. */
export default async function ViewAsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { user: me, allowed } = await requireStaff("canViewPlayers");
  const [{ id }, { tab: raw }] = await Promise.all([params, searchParams]);
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user || user.anonymisedAt) notFound();
  const keys = (Object.keys(TABS) as Tab[]).filter((k) => (k === "billing" ? allowed("canViewRevenue") || allowed("canManageSubscriptions") : k === "cars" ? allowed("canApproveCars") : k === "applications" ? allowed("canReviewApplications") : true));
  const tab = keys.find((k) => k === raw) ?? "overview", Current = TABS[tab][1], base = `/dashboard/players/${id}`;
  if (!raw) await audit({ actor: me, action: "player.account_viewed", entity: "User", entityId: id });
  return (
    <>
      <PageHead back={[base, "Back to the player"]} title={`${userName(user)}'s account`} />
      <Notice className="mb-6">This is what the player sees. You can look at every tab, but nothing can be clicked or changed here.</Notice>
      <LinkTabs label="Account" current={tab} tabs={keys.map((k) => ({ key: k, label: TABS[k][0], href: `${base}/view?tab=${k}` }))} />
      <div inert key={tab}><Current user={user} /></div>
    </>
  );
}

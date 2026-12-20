import { ActionButton, RemoveButton } from "@/components/dashboard/forms";
import { ContentList } from "@/components/dashboard/content-list";
import { DataTable } from "@/components/dashboard/data-table";
import { PackageDrawer } from "@/components/dashboard/package-drawer";
import { PageHead, Panel } from "@/components/dashboard/ui";
import { Badge } from "@/components/ui/badge";
import { Notice } from "@/components/ui/misc";
import type { Params, RowOf } from "@/lib/dashboard/tables";
import { INTERVAL_LABEL, formatZAR } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/session";
import { mediaUrl } from "@/lib/storage";
import { ICON_KEYS } from "@/lib/validation/dashboard";
import Link from "next/link";

export const metadata = { title: "Packages" };
const ICONS = [...ICON_KEYS];
const BLANK = { name: "", slug: "", subtitle: "", badgeText: "", entitlementText: "", image: null, crownStyle: "SILVER", accentColor: "", description: "", price: "", interval: "MONTHLY", carsPerMonth: "1", stockLimit: "", walkInMlo: false, priorityQueue: true, discordRoleId: "", visible: true, featured: false };
const valuesOf = (p: RowOf<"packages">) => ({
  name: p.name, slug: p.slug, subtitle: p.subtitle, badgeText: p.badgeText ?? "", entitlementText: p.entitlementText, image: p.imageUrl ? { ref: p.imageUrl, url: mediaUrl(p.imageUrl) } : null, crownStyle: p.crownStyle, accentColor: p.accentColor ?? "", description: p.description,
  price: (p.priceCents / 100).toFixed(2), interval: p.interval, carsPerMonth: String(p.carsPerMonth), stockLimit: p.stockLimit === null ? "" : String(p.stockLimit), walkInMlo: p.walkInMlo, priorityQueue: p.priorityQueue, discordRoleId: p.discordRoleId ?? "", visible: p.visible, featured: p.featured,
});

export default async function PackagesPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireStaff("canManageProducts");
  const sp = await searchParams;
  const [live, old] = await Promise.all([
    prisma.package.findMany({ where: { archivedAt: null }, orderBy: [{ sortOrder: "asc" }, { priceCents: "asc" }] }),
    prisma.$queryRaw<{ slug: string; name: string; n: bigint }[]>`SELECT p.slug, p.name, COUNT(*) AS n FROM Subscription s JOIN Package p ON p.id = s.packageId WHERE s.status IN ('ACTIVE', 'PAST_DUE') AND s.chargedAmountCents <> p.priceCents GROUP BY p.slug, p.name`,
  ]);
  return (
    <>
      <PageHead title="Packages" action={<PackageDrawer label="Add a package" values={BLANK} perks={[]} subscribers={0} icons={ICONS} />}>The website shows exactly what you save here.</PageHead>
      {old.length > 0 && <Notice tone="gold" className="mb-6" title="Some subscribers pay a different price">{old.map((o, i) => <span key={o.slug}>{i > 0 && ", "}<Link href={`/dashboard/subscriptions?tier=${o.slug}&status=ACTIVE`} className="underline">{String(o.n)} on {o.name}</Link></span>)}. They keep their price until you move them from their subscription page.</Notice>}
      <DataTable
        table="packages" base="/dashboard/packages" sp={sp} hide={["order"]} empty="Add your first package and it shows up on the website."
        cells={{
          name: (p) => <span className="font-semibold">{p.name}</span>,
          price: (p) => <>{formatZAR(p.priceCents)} <span className="text-muted">{INTERVAL_LABEL[p.interval]}</span></>,
          visible: (p) => <Badge tone={p.archivedAt ? "muted" : p.visible ? "success" : "gold"}>{p.archivedAt ? "Archived" : p.visible ? "On sale" : "Hidden"}</Badge>,
        }}
        actions={(p) => p.archivedAt ? <ActionButton button={{ label: "Bring back", size: "sm" }} url={`/api/dashboard/packages/${p.id}`} method="PATCH" body={{ restore: true }} done="Package is back, hidden for now" /> : (
          <>
            <ActionButton button={{ label: p.visible ? "Hide" : "Put on sale", size: "sm", variant: "ghost" }} url={`/api/dashboard/packages/${p.id}`} method="PATCH" body={{ visible: !p.visible }} done={p.visible ? "Hidden from the website" : "On sale"} />
            <PackageDrawer label="Edit" id={p.id} values={valuesOf(p)} perks={p.perks.map(({ label, icon }) => ({ label, icon }))} subscribers={p._count.subscriptions} icons={ICONS} />
            <RemoveButton url={`/api/dashboard/packages/${p.id}`} what={p.name} done="Package removed">{p._count.subscriptions > 0 ? `${p._count.subscriptions} people subscribe to ${p.name}. They keep it and keep paying. Nobody new can buy it.` : "It leaves the website at once. If anyone ever bought it, it is archived so invoices stay correct."}</RemoveButton>
          </>
        )}
      />
      <Panel title="Order on the website" className="mt-8"><ContentList url="/api/dashboard/packages" orderUrl="/api/dashboard/packages" noun="Package" items={live.map((p) => ({ id: p.id, title: p.name, note: formatZAR(p.priceCents), badge: p.visible ? undefined : "Hidden" }))} /></Panel>
    </>
  );
}

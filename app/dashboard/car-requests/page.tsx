import { CarBoard, CarDrawer, type CarCard } from "@/components/dashboard/car-board";
import { DataTable } from "@/components/dashboard/data-table";
import { Filters } from "@/components/dashboard/filters";
import { LinkTabs, PageHead, Person } from "@/components/dashboard/ui";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { TABLES, userName, type Params, type RowOf } from "@/lib/dashboard/tables";
import { formatDateShort } from "@/lib/format";
import { asList } from "@/lib/lists";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/session";
import { mediaUrl } from "@/lib/storage";

export const metadata = { title: "Car requests" };
const STATUSES = ["PENDING", "APPROVED", "INSTALLED", "REJECTED"] as const;
const toCard = (r: RowOf<"cars">): CarCard => ({
  id: r.id, car: r.carName, status: r.status, priority: r.priority, tier: r.subscription.package.name, used: `${r.subscription.carsUsed} of ${r.subscription.carsAllowance}`, player: { id: r.user.id, name: userName(r.user) }, link: r.referenceUrl, notes: r.notes,
  images: asList(r.imageUrls).map((i) => mediaUrl(i)), createdAt: r.createdAt.toISOString(), events: r.events.map((e) => ({ id: e.id, status: e.status, note: e.note, at: e.createdAt.toISOString(), by: e.actor?.name ?? null })),
});

export default async function CarRequestsPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireStaff("canApproveCars");
  const sp = await searchParams, table = sp.view === "table", base = "/dashboard/car-requests", t = TABLES.cars;
  const where = t.where({ ...sp, status: undefined });
  const [groups, counts, tiers] = table ? [[], [], []] : await Promise.all([
    Promise.all(STATUSES.map((status) => t.find({ where: { AND: [where, { status }] }, orderBy: status === "PENDING" ? [{ priority: "desc" }, { createdAt: "asc" }] : [{ updatedAt: "desc" }], take: status === "PENDING" ? 60 : 15 }))),
    Promise.all(STATUSES.map((status) => prisma.carRequest.count({ where: { AND: [where, { status }] } }))),
    prisma.package.findMany({ orderBy: { sortOrder: "asc" }, select: { slug: true, name: true } }),
  ]);
  const params = Object.fromEntries(Object.entries(sp).filter(([, v]) => v));
  return (
    <>
      <PageHead title="Car requests">Priority requests come first. Players get an email and a Discord message at every step.</PageHead>
      <LinkTabs label="View" current={table ? "table" : "board"} tabs={[{ key: "board", label: "Board", href: base }, { key: "table", label: "Table", href: `${base}?view=table` }]} />
      {table ? (
        <DataTable table="cars" base={base} sp={sp} empty="Nobody has asked for a car yet." cells={{ car: (r) => <span className="font-semibold">{r.carName}</span>, player: (r) => <Person user={r.user} />, status: (r) => <StatusBadge status={r.status} />, priority: (r) => r.priority && <Badge tone="gold">Priority</Badge>, date: (r) => formatDateShort(r.createdAt) }} actions={(r) => <CarDrawer card={toCard(r)} />} />
      ) : (
        <>
          <Filters base={base} params={params} filters={[{ key: "q", label: "Car or player", type: "search", options: [] }, { key: "tier", label: "Package", type: "select", options: tiers.map((p) => [p.slug, p.name]) }]} />
          <CarBoard cards={groups.flat().map(toCard)} counts={{ PENDING: counts[0], APPROVED: counts[1], INSTALLED: counts[2], REJECTED: counts[3] }} />
        </>
      )}
    </>
  );
}

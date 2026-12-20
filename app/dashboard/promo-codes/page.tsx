import { DataTable } from "@/components/dashboard/data-table";
import { EditDrawer, RemoveButton, type FieldDef } from "@/components/dashboard/forms";
import { PageHead } from "@/components/dashboard/ui";
import { Badge } from "@/components/ui/badge";
import type { Params } from "@/lib/dashboard/tables";
import { formatDateTime, formatZAR, toSastInput } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/session";

export const metadata = { title: "Promo codes" };
const BLANK = { code: "", discountType: "PERCENT", value: "", duration: "FIRST_PAYMENT", packageIds: [], maxUses: "", startsAt: "", expiresAt: "", active: true };

export default async function PromosPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireStaff("canManagePromos");
  const packages = await prisma.package.findMany({ where: { archivedAt: null }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true } });
  const fields: FieldDef[] = [
    { name: "code", label: "Code", required: true, half: true, hint: "Players type this at checkout." },
    { name: "active", label: "Switched on", type: "switch", half: true },
    { name: "discountType", label: "Discount", type: "select", options: [["PERCENT", "Percentage"], ["FIXED", "Amount in rand"]], half: true },
    { name: "value", label: "How much", required: true, half: true, hint: "20 for 20%, or 50.00 for R50." },
    { name: "duration", label: "Applies to", type: "select", options: [["FIRST_PAYMENT", "The first payment only"], ["EVERY_PAYMENT", "Every payment"]] },
    { name: "packageIds", label: "Packages", type: "checks", options: packages.map((p) => [p.id, p.name]), hint: "Tick none to allow every package." },
    { name: "maxUses", label: "Most uses", type: "number", half: true, hint: "Leave empty for no limit." },
    { name: "startsAt", label: "Starts (optional)", type: "datetime", half: true }, { name: "expiresAt", label: "Ends (optional)", type: "datetime", half: true },
  ];
  return (
    <>
      <PageHead title="Promo codes" action={<EditDrawer button={{ label: "Add a code", variant: "primary" }} title="Add a promo code" fields={fields} values={BLANK} url="/api/dashboard/content/promos" done="Code added" submit="Add code" />}>Times are South African time.</PageHead>
      <DataTable
        table="promos" base="/dashboard/promo-codes" sp={await searchParams} hide={["created"]} empty="Make a code for an event or a giveaway."
        cells={{ code: (c) => <span className="font-semibold">{c.code}</span>, discount: (c) => <>{c.discountType === "PERCENT" ? `${c.discountValue}%` : formatZAR(c.discountValue)} <span className="text-muted">{c.duration === "EVERY_PAYMENT" ? "every payment" : "first payment"}</span></>, expires: (c) => (c.expiresAt ? formatDateTime(c.expiresAt) : "No end"), active: (c) => <Badge tone={!c.active ? "muted" : c.expiresAt && c.expiresAt < new Date() ? "gold" : "success"}>{!c.active ? "Off" : c.expiresAt && c.expiresAt < new Date() ? "Ended" : "On"}</Badge> }}
        actions={(c) => (
          <>
            <EditDrawer button={{ label: "Edit", size: "sm" }} title={`Edit ${c.code}`} fields={fields} url={`/api/dashboard/content/promos/${c.id}`} method="PATCH" done="Code saved" values={{ code: c.code, discountType: c.discountType, value: c.discountType === "PERCENT" ? String(c.discountValue) : (c.discountValue / 100).toFixed(2), duration: c.duration, packageIds: c.packages.map((p) => p.id), maxUses: c.maxUses ? String(c.maxUses) : "", startsAt: c.startsAt ? toSastInput(c.startsAt) : "", expiresAt: c.expiresAt ? toSastInput(c.expiresAt) : "", active: c.active }} />
            <RemoveButton url={`/api/dashboard/content/promos/${c.id}`} what={c.code} done="Code deleted" />
          </>
        )}
      />
    </>
  );
}

import Link from "next/link";
import { DataTable } from "@/components/dashboard/data-table";
import { PageHead, Person } from "@/components/dashboard/ui";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Params } from "@/lib/dashboard/tables";
import { INTERVAL_LABEL, formatDateShort, formatZAR } from "@/lib/format";
import { requireStaff } from "@/lib/session";

export const metadata = { title: "Subscriptions" };

export default async function SubscriptionsPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireStaff("canManageSubscriptions");
  return (
    <>
      <PageHead title="Subscriptions" />
      <DataTable
        table="subscriptions" base="/dashboard/subscriptions" sp={await searchParams} empty="Subscriptions show up here after the first payment."
        cells={{
          player: (s) => <Person user={s.user} />,
          status: (s) => <span className="flex items-center gap-2"><StatusBadge status={s.status} />{s.cancelAtPeriodEnd && s.status === "ACTIVE" && <span className="text-sm text-muted">Ending</span>}</span>,
          charged: (s) => <>{formatZAR(s.chargedAmountCents)} <span className="text-muted">{INTERVAL_LABEL[s.interval]}</span>{s.status === "ACTIVE" && s.chargedAmountCents !== s.package.priceCents && <span className="block text-sm text-gold">Package costs {formatZAR(s.package.priceCents)}</span>}</>,
          ends: (s) => formatDateShort(s.currentPeriodEnd), started: (s) => formatDateShort(s.createdAt),
        }}
        actions={(s) => <Button asChild size="sm" variant="outline"><Link href={`/dashboard/subscriptions/${s.id}`}>Open</Link></Button>}
      />
    </>
  );
}

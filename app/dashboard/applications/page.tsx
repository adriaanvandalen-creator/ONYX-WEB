import Link from "next/link";
import { DataTable } from "@/components/dashboard/data-table";
import { BulkReview } from "@/components/dashboard/review";
import { PageHead, Person } from "@/components/dashboard/ui";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Params } from "@/lib/dashboard/tables";
import { timeAgo } from "@/lib/format";
import { requireStaff } from "@/lib/session";

export const metadata = { title: "Applications" };

export default async function ApplicationsPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireStaff("canReviewApplications");
  return (
    <>
      <PageHead title="Whitelist applications">The oldest one is at the top.</PageHead>
      <DataTable
        table="applications" base="/dashboard/applications" sp={await searchParams} empty="Nobody has applied yet." selectable={(a) => a.status === "PENDING"} bulk={<BulkReview />}
        cells={{ player: (a) => <Person user={a.user} />, score: (a) => (a.score === null ? "" : `${a.score}/10`), status: (a) => <StatusBadge status={a.status} />, date: (a) => timeAgo(a.createdAt) }}
        actions={(a) => <Button asChild size="sm" variant={a.status === "PENDING" ? "primary" : "outline"}><Link href={`/dashboard/applications/${a.id}`}>{a.status === "PENDING" ? "Review" : "Open"}</Link></Button>}
      />
    </>
  );
}

import Link from "next/link";
import { DataTable } from "@/components/dashboard/data-table";
import { PageHead, Person } from "@/components/dashboard/ui";
import { StatusBadge } from "@/components/ui/badge";
import type { Params } from "@/lib/dashboard/tables";
import { timeAgo } from "@/lib/format";
import { requireStaff } from "@/lib/session";

export const metadata = { title: "Tickets" };

export default async function TicketsPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireStaff("canHandleTickets");
  return (
    <>
      <PageHead title="Tickets" />
      <DataTable table="tickets" base="/dashboard/tickets" sp={await searchParams} empty="No tickets. Lekker quiet." cells={{ subject: (t) => <Link href={`/dashboard/tickets/${t.id}`} className="text-link">{t.subject}</Link>, player: (t) => (t.user ? <Person user={t.user} /> : <>{t.guestName} <span className="text-muted">(guest)</span></>), status: (t) => <StatusBadge status={t.status} />, assignee: (t) => t.assignee?.name ?? <span className="text-muted">Nobody</span>, updated: (t) => timeAgo(t.lastReplyAt) }} />
    </>
  );
}

import { notFound } from "next/navigation";
import { StaffReply, TicketControls } from "@/components/dashboard/ticket-desk";
import { Facts, PageHead, Panel, Person } from "@/components/dashboard/ui";
import { TicketThread } from "@/components/site/ticket-thread";
import { StatusBadge } from "@/components/ui/badge";
import { userName } from "@/lib/dashboard/tables";
import { formatDateTime } from "@/lib/format";
import { canUser } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { getPermissionRows, requireStaff } from "@/lib/session";

export const metadata = { title: "Ticket" };

export default async function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff("canHandleTickets");
  const { id } = await params;
  const [t, people, rows] = await Promise.all([
    prisma.ticket.findUnique({ where: { id }, include: { user: { include: { subscriptions: { where: { status: { in: ["ACTIVE", "PAST_DUE"] } }, include: { package: { select: { name: true } } }, take: 1 } } }, messages: { orderBy: { createdAt: "asc" } } } }),
    prisma.user.findMany({ where: { role: { not: "PLAYER" }, anonymisedAt: null }, select: { id: true, name: true, discordTag: true, email: true, role: true, customAccess: true, accessKeys: true }, orderBy: { name: "asc" } }),
    getPermissionRows(),
  ]);
  if (!t) notFound();
  const staff = people.filter((s) => canUser(s, "canHandleTickets", rows) || s.id === t.assigneeId);
  return (
    <>
      <PageHead back={["/dashboard/tickets", "All tickets"]} title={<span className="flex flex-wrap items-center gap-4">{t.subject} <StatusBadge status={t.status} /></span>}>Ticket #{t.number}, {t.category.toLowerCase()}</PageHead>
      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="grid content-start gap-5"><TicketThread messages={t.messages} /><StaffReply id={t.id} closed={t.status === "RESOLVED" || t.status === "CLOSED"} /></div>
        <aside className="grid content-start gap-5 xl:order-none">
          <Panel><TicketControls key={`${t.status}${t.assigneeId}`} id={t.id} status={t.status} assigneeId={t.assigneeId ?? ""} staff={staff.map((s) => [s.id, userName(s)])} /></Panel>
          <Panel title="From"><Facts rows={t.user ? [["Player", <Person key="p" user={t.user} />], ["Discord", t.user.discordTag], ["Package", t.user.subscriptions[0]?.package.name], ["Opened", formatDateTime(t.createdAt)]] : [["Name", t.guestName], ["Email", t.guestEmail], ["Account", "Guest, not signed in"], ["Opened", formatDateTime(t.createdAt)]]} /></Panel>
        </aside>
      </div>
    </>
  );
}

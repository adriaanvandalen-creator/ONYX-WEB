import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { TicketReply } from "@/components/site/ticket-forms";
import { TicketThread } from "@/components/site/ticket-thread";
import { StatusBadge } from "@/components/ui/badge";
import { Notice } from "@/components/ui/misc";
import { formatDateTime } from "@/lib/format";
import { getCurrentUser } from "@/lib/session";
import { readableTicket } from "@/lib/tickets";

export const metadata: Metadata = { title: "Your ticket", robots: { index: false }, referrer: "no-referrer" };

export default async function TicketPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string }> }) {
  const [{ id }, { t }, user] = await Promise.all([params, searchParams, getCurrentUser()]);
  const ticket = await readableTicket(id, user, t);
  if (!ticket) { if (!user && !t) redirect(`/signin?callbackUrl=${encodeURIComponent(`/support/${id}`)}`); notFound(); }
  return (
    <div className="container max-w-4xl pb-28 pt-[calc(var(--header-h)+3rem)]">
      <Link href="/support" className="text-link">All support</Link>
      <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <h1 className="min-w-0 max-w-[24ch] break-words text-[clamp(1.9rem,4vw,2.8rem)] font-bold leading-tight">{ticket.subject}</h1>
        <StatusBadge status={ticket.status} className="mt-2" />
      </div>
      <p className="mt-2 text-muted">Ticket #{ticket.number}, {ticket.category.toLowerCase()}, opened {formatDateTime(ticket.createdAt)} SAST</p>
      {!ticket.userId && <Notice className="mt-6">Save this page or keep the email we sent you. The link is the only way back to this ticket.</Notice>}
      <div className="mt-8"><TicketThread messages={ticket.messages} /></div>
      <div className="mt-10 border-t pt-8">{ticket.status === "CLOSED" ? <p className="text-muted">This ticket is closed. <Link href="/support" className="text-link">Open a new one</Link> if you still need help.</p> : <TicketReply id={ticket.id} token={t} canAttach={Boolean(user && ticket.userId === user.id)} />}</div>
    </div>
  );
}

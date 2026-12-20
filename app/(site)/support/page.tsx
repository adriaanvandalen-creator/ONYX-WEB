import Image from "next/image";
import Link from "next/link";
import { SectionHeading } from "@/components/brand/heading";
import { TicketForm } from "@/components/site/ticket-forms";
import { StatusBadge } from "@/components/ui/badge";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { timeAgo } from "@/lib/format";
import { pageMeta } from "@/lib/seo";

export const generateMetadata = () => pageMeta({ title: "Support", description: "Open a ticket for billing, bugs, reports and appeals. You can do it without an account.", path: "/support" });

export default async function SupportPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const [user, { category }, settings] = await Promise.all([getCurrentUser(), searchParams, getSettings()]);
  const tickets = user ? await prisma.ticket.findMany({ where: { userId: user.id }, orderBy: { lastReplyAt: "desc" }, take: 8 }) : [];
  return (
    <div className="container grid gap-x-20 gap-y-16 pb-28 pt-[calc(var(--header-h)+3rem)] lg:grid-cols-[1.35fr_1fr]">
      <div>
        <SectionHeading as="h1" auto size="xl" title="Support" intro="Tell us what went wrong and a real person will answer. Your ticket stays private between you and staff." className="mb-10" />
        <TicketForm signedIn={Boolean(user)} category={category} />
      </div>
      <aside className="lg:pt-2">
        <div className="relative aspect-[4/3] overflow-hidden bg-panel"><Image src="/photos/johannesburg-street.webp" alt="A Johannesburg street" fill sizes="(max-width: 1024px) 100vw, 480px" className="object-cover" /></div>
        {tickets.length > 0 && (
          <section className="mt-8">
            <h2 className="text-xl font-semibold">Your tickets</h2>
            <ul className="mt-3 border-t">
              {tickets.map((t) => (
                <li key={t.id} className="relative flex items-center justify-between gap-4 border-b py-3.5 hover:bg-chrome-1/[0.04]">
                  <div className="min-w-0"><Link href={`/support/${t.id}`} className="block truncate font-medium after:absolute after:inset-0">{t.subject}</Link><p className="text-sm text-muted">#{t.number}, updated {timeAgo(t.lastReplyAt)}</p></div>
                  <StatusBadge status={t.status} />
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="mt-8">
          <h2 className="text-xl font-semibold">Quick answers</h2>
          <ul className="mt-3 grid gap-2.5">
            <li><Link href="/packages" className="text-link">Billing and cancelling</Link></li>
            <li><Link href="/join" className="text-link">FiveM will not start or connect</Link></li>
            <li><Link href="/rules" className="text-link">What the rules say</Link></li>
            {settings.discord.inviteUrl && <li><a href={settings.discord.inviteUrl} target="_blank" rel="noreferrer" className="text-link">Ask the community on Discord</a></li>}
          </ul>
        </section>
      </aside>
    </div>
  );
}

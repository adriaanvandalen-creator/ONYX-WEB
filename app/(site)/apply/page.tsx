import Link from "next/link";
import { SectionHeading } from "@/components/brand/heading";
import { AgeNotice } from "@/components/site/age";
import { ApplyForm } from "@/components/site/apply-form";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/misc";
import { MIN_AGE } from "@/lib/age";
import { botConfigured } from "@/lib/discord";
import { formatDateTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { pageMeta } from "@/lib/seo";
import { requireUser } from "@/lib/session";
import { getSettings } from "@/lib/settings";

export const generateMetadata = () => pageMeta({ title: "Whitelist application", description: `Apply to play on ONYX RP. You must be ${MIN_AGE} or older.`, path: "/apply" });

export default async function ApplyPage({ searchParams }: { searchParams: Promise<{ again?: string; invite?: string }> }) {
  const user = await requireUser("/apply");
  const [latest, settings, { again, invite: problem }] = await Promise.all([prisma.whitelistApplication.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }), getSettings(), searchParams]);
  const status = user.whitelisted ? "APPROVED" : latest?.status;
  const showForm = !status || status === "CHANGES_REQUESTED" || (status === "DENIED" && again === "1");
  const invite = settings.discord.inviteUrl, discord = Boolean(invite) || botConfigured();
  return (
    <div className="container pb-28 pt-[calc(var(--header-h)+3rem)]">
      <SectionHeading as="h1" auto size="lg" title="Whitelist application" intro={showForm ? "About 20 minutes. Take your time, because staff read every answer." : undefined} className={showForm ? "mb-8" : "mb-12"} />
      {showForm && <AgeNotice className="mb-12" />}
      {status === "CHANGES_REQUESTED" && latest && (
        <Notice tone="gold" title="Staff asked for a few changes" className="mb-10 max-w-3xl"><p className="whitespace-pre-line">{latest.reviewNote}</p><p className="mt-2">Your earlier answers are filled in below. Fix what they asked for and send it again.</p></Notice>
      )}
      {showForm ? (
        <ApplyForm userId={user.id} discordTag={user.discordTag ?? ""} initial={status === "CHANGES_REQUESTED" ? Object.fromEntries(Object.entries(latest!.answers as Record<string, unknown>).filter(([k]) => k !== "rulesAgreed").map(([k, v]) => [k, String(v)])) : undefined} />
      ) : (
        <div className="max-w-2xl border bg-black p-7 sm:p-9">
          <StatusBadge status={status!} />
          <h2 className="mt-4 text-[1.9rem] font-semibold leading-tight">{status === "PENDING" ? "Your application is with staff" : status === "APPROVED" ? "You are on the whitelist" : "Not this time"}</h2>
          <p className="mt-3 leading-relaxed text-text/85">
            {status === "PENDING" ? `Sent ${formatDateTime(latest!.createdAt)} SAST. We will email you and message you on Discord as soon as someone has read it.`
              : status === "APPROVED" ? `Welcome to ONYX RP. ${discord ? "Join our Discord first, then start" : "Start"} FiveM, connect, and introduce yourself to someone on your first day.`
              : "Staff did not approve this application. You can read the feedback, work on it and apply again."}
          </p>
          {problem && status === "APPROVED" && <Notice tone="gold" className="mt-5">We could not make your Discord invite just now. Try again in a minute, or <Link href="/support" className="underline">ask support</Link>.</Notice>}
          {latest?.reviewNote && status !== "PENDING" && <blockquote className="mt-5 whitespace-pre-line border-l-2 border-chrome-1/40 pl-4 text-text">{latest.reviewNote}</blockquote>}
          <div className="mt-7 flex flex-wrap gap-3">
            {status === "APPROVED" && discord && <Button asChild><a href="/api/discord-invite" target="_blank" rel="noreferrer">Join our Discord</a></Button>}
            {status === "APPROVED" && <Button asChild variant={discord ? "outline" : "primary"}><Link href="/join">How to connect</Link></Button>}
            {status === "PENDING" && invite && <Button asChild><a href={invite} target="_blank" rel="noreferrer">Open Discord</a></Button>}
            {status === "DENIED" && <Button asChild><Link href="/apply?again=1">Apply again</Link></Button>}
            <Button asChild variant="outline"><Link href="/rules">Read the rules</Link></Button>
          </div>
        </div>
      )}
    </div>
  );
}

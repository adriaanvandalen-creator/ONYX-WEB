import Link from "next/link";
import { notFound } from "next/navigation";
import { ReviewPanel, SendInvite } from "@/components/dashboard/review";
import { PageHead, Panel, Person } from "@/components/dashboard/ui";
import { StatusBadge } from "@/components/ui/badge";
import { CopyButton } from "@/components/ui/copy-button";
import { Notice } from "@/components/ui/misc";
import { botConfigured } from "@/lib/discord";
import { formatDateTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/session";
import { QUESTION_LABELS, SCENARIOS } from "@/lib/validation/public";

export const metadata = { title: "Application" };
const SECTIONS: [string, (keyof typeof QUESTION_LABELS)[]][] = [["Their character", ["characterName", "backstory"]], ["Scenarios", ["scenario1", "scenario2"]], ["What they know", ["rp", "metagaming", "powergaming", "failRp", "nvl", "vdmRdm"]], ["Experience", ["previousServers", "hours", "characters"]], ["About them", ["discord", "age", "timezone", "foundUs"]]];
const LABELS: Partial<Record<keyof typeof QUESTION_LABELS, string>> = { scenario1: SCENARIOS[0], scenario2: SCENARIOS[1] };

export default async function ApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff("canReviewApplications");
  const { id } = await params;
  const a = await prisma.whitelistApplication.findUnique({ where: { id }, include: { user: true, reviewer: { select: { name: true } } } });
  if (!a) notFound();
  const [next, past] = await Promise.all([
    prisma.whitelistApplication.findFirst({ where: { status: "PENDING", id: { not: id } }, orderBy: { createdAt: "asc" }, select: { id: true } }),
    prisma.whitelistApplication.findMany({ where: { userId: a.userId, id: { not: id } }, orderBy: { createdAt: "desc" }, take: 5, select: { id: true, status: true, createdAt: true, reviewNote: true } }),
  ]);
  const answers = a.answers as Record<string, unknown>;
  const invite = a.user.discordInviteExpires && a.user.discordInviteExpires > new Date() ? a.user.discordInvite : null;
  return (
    <>
      <PageHead back={["/dashboard/applications", "All applications"]} title={<span className="flex flex-wrap items-center gap-4">{String(answers.characterName ?? "Application")} <StatusBadge status={a.status} /></span>} action={next && a.status !== "PENDING" ? <Link href={`/dashboard/applications/${next.id}`} className="text-link">Next in the queue</Link> : undefined}>From <Person user={a.user} />, {formatDateTime(a.createdAt)}</PageHead>
      <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <div className="grid content-start gap-5">
          {SECTIONS.map(([title, keys]) => (
            <Panel key={title} title={title}><dl className="grid gap-5">{keys.map((k) => <div key={k}><dt className="text-[0.95rem] leading-relaxed text-muted">{LABELS[k] ?? QUESTION_LABELS[k]}</dt><dd className="mt-1 max-w-[75ch] whitespace-pre-wrap break-words leading-relaxed">{String(answers[k] ?? "")}</dd></div>)}</dl></Panel>
          ))}
        </div>
        <aside className="grid content-start gap-5 xl:sticky xl:top-8 xl:self-start">
          {a.reviewNote && <Notice title={`Message from ${a.reviewer?.name ?? "staff"}`}>{a.reviewNote}</Notice>}
          <Panel title="Review"><ReviewPanel key={a.id} id={a.id} score={a.score} staffNotes={a.staffNotes ?? ""} decided={a.status !== "PENDING"} next={next?.id ?? null} /></Panel>
          {a.status === "APPROVED" && a.user.whitelisted && (
            <Panel title="Discord invite">
              {invite ? <><p className="mb-2 text-muted">Only their Discord account can use it, once, until {formatDateTime(a.user.discordInviteExpires!)}.</p><p className="mb-4 flex flex-wrap items-center gap-x-2 break-all font-medium">{invite}<CopyButton value={invite} /></p></> : <p className="mb-4 text-muted">{botConfigured() ? "No personal invite is open. They may have joined already." : "The bot is not connected, so players get the invite link from Settings instead."}</p>}
              <SendInvite id={a.id} />
            </Panel>
          )}
          {past.length > 0 && <Panel title="Earlier applications"><ul>{past.map((x) => <li key={x.id} className="border-t py-3 first:border-t-0 first:pt-0"><div className="flex items-center justify-between gap-3"><Link href={`/dashboard/applications/${x.id}`} className="text-link">{formatDateTime(x.createdAt)}</Link><StatusBadge status={x.status} /></div>{x.reviewNote && <p className="mt-1.5 text-[0.95rem] text-muted">{x.reviewNote}</p>}</li>)}</ul></Panel>}
        </aside>
      </div>
    </>
  );
}

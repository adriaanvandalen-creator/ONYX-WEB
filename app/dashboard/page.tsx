import { Check } from "lucide-react";
import Link from "next/link";
import { RevenueChart, TierDonut } from "@/components/dashboard/charts";
import { PageHead, Panel, Stat } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/misc";
import { getLastCron, getLaunchList, getQueues, getRevenue } from "@/lib/dashboard/overview";
import { getServerStatus } from "@/lib/fivem";
import { formatZAR, timeAgo } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/session";

const SLOTS = 4;

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const { user, allowed } = await requireStaff();
  const money = allowed("canViewRevenue");
  const [{ denied }, q, r, status, launch, cron, order] = await Promise.all([
    searchParams, getQueues(), money ? getRevenue() : null, getServerStatus(),
    allowed("canEditSettings") ? getLaunchList() : [], allowed("canEditSettings") ? getLastCron() : null,
    money ? prisma.package.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true } }) : [],
  ]);
  const queue = ([
    ["canApproveCars", q.cars, "car request", "car requests", "/dashboard/car-requests"], ["canReviewApplications", q.applications, "application", "applications", "/dashboard/applications?status=PENDING"],
    ["canHandleTickets", q.tickets, "open ticket", "open tickets", "/dashboard/tickets?status=OPEN"], ["canManageGallery", q.gallery, "gallery shot", "gallery shots", "/dashboard/gallery"], ["canViewPlayers", q.deletions, "deletion request", "deletion requests", "/dashboard/players?status=deletion"],
  ] as const).filter(([p]) => allowed(p));
  const waiting = queue.filter((x) => x[1] > 0);
  // A package keeps its colour whatever else changes. Past four, packages share one grey slice.
  const slot = (id: string) => order.findIndex((p) => p.id === id);
  const tiers = r ? [...r.tiers.filter((t) => slot(t.id) < SLOTS).map((t) => ({ name: t.name, count: t.count, color: `var(--chart-${slot(t.id) + 1})` }))] : [];
  const other = r ? r.tiers.filter((t) => slot(t.id) >= SLOTS).reduce((n, t) => n + t.count, 0) : 0;
  if (other) tiers.push({ name: "Other packages", count: other, color: "var(--chart-rest)" });
  const todo = launch.filter((l) => !l.done);
  return (
    <>
      <PageHead title={waiting.length ? "Waiting for you" : "Nothing is waiting for you"} action={<>{allowed("canPublishNews") && <Button asChild><Link href="/dashboard/news/new">Write a post</Link></Button>}{allowed("canManageProducts") && <Button asChild variant="outline"><Link href="/dashboard/packages">Edit packages</Link></Button>}{allowed("canEditSettings") && <Button asChild variant="outline"><Link href="/dashboard/settings">Settings</Link></Button>}</>} />
      {denied && <Notice tone="gold" className="mb-6">You do not have access to that page. An owner can change this under Staff access.</Notice>}
      {waiting.length > 0 && (
        <ul className="mb-8 grid gap-px border bg-chrome-1/10 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))]">
          {waiting.map(([, n, one, many, href]) => <li key={many} className="bg-black"><Link href={href} className="block px-5 py-5 transition-colors duration-micro hover:bg-panel"><span className="block text-[2.4rem] font-bold leading-none">{n}</span><span className="mt-1.5 block underline decoration-chrome-1/30 underline-offset-4">{n === 1 ? one : many}</span></Link></li>)}
        </ul>
      )}
      {r && (
        <>
          <dl className="mb-8 grid grid-cols-2 gap-x-6 gap-y-7 border bg-black p-5 sm:grid-cols-3 sm:p-6 lg:grid-cols-6 lg:gap-x-5">
            <Stat label="Monthly income" value={formatZAR(r.mrr)} note="Expected each month from active subscriptions" />
            <Stat label="Active subscribers" value={r.active} note={`${formatZAR(r.arpu)} each on average`} />
            <Stat label="New this month" value={r.fresh} />
            <Stat label="Cancelled this month" value={r.cancelled} />
            <Stat label="Churn" value={r.churn === null ? "None yet" : `${r.churn.toFixed(1)}%`} note="Left since the first of the month" />
            <Stat label="Players online" value={status.state === "online" ? status.players : status.state === "offline" ? "Offline" : "Not set"} note={status.state === "online" ? `of ${status.maxPlayers} slots` : status.state === "offline" ? "The server does not answer" : <Link href="/dashboard/settings?tab=server" className="underline">Add the server address</Link>} />
          </dl>
          <div className="grid gap-5 xl:grid-cols-[1.7fr_1fr]"><RevenueChart months={r.months} /><TierDonut tiers={tiers} /></div>
        </>
      )}
      {!r && <dl className="border bg-black p-6"><Stat label="Players online" value={status.state === "online" ? status.players : "Offline"} /></dl>}
      {user.role === "OWNER" && todo.length > 0 && (
        <Panel title="Before you go live" className="mt-8" action={<span className="text-muted">{launch.length - todo.length} of {launch.length} done</span>}>
          <ul className="grid gap-x-10 md:grid-cols-2">
            {launch.map((l) => (
              <li key={l.title} className="flex gap-3.5 border-t py-3.5">
                <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center border-2 ${l.done ? "border-success bg-success text-void" : "border-chrome-1/30"}`}>{l.done && <Check className="h-3.5 w-3.5" strokeWidth={3} aria-label="Done" />}</span>
                <div><p className="font-semibold">{l.href && !l.done ? <Link href={l.href} className="text-link">{l.title}</Link> : l.title}</p>{!l.done && <p className="text-[0.95rem] leading-relaxed text-muted">{l.help}</p>}</div>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      {cron && !cron.ok && <Notice tone="danger" className="mt-6" title={`The nightly job failed ${timeAgo(cron.at)}`}>{cron.error} Run it again under <Link href="/dashboard/settings?tab=system" className="underline">Settings</Link>.</Notice>}
    </>
  );
}

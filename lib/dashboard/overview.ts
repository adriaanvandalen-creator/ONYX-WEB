import "server-only";
import { env } from "../env";
import { discordLoginEnabled } from "../auth";
import { botConfigured } from "../discord";
import { prisma } from "../prisma";
import { getSettings, getSystemValue } from "../settings";
import { monthlyCents } from "../subscriptions/logic";

const SAST = 2 * 3600_000;
/** First moment of a month in South African time, counted from this month. */
export function monthStart(now: Date, offset = 0) {
  const d = new Date(now.getTime() + SAST);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + offset, 1) - SAST);
}

export async function getRevenue(now = new Date()) {
  const start = monthStart(now), from = monthStart(now, -11);
  const [live, startCount, fresh, lost, rows] = await Promise.all([
    prisma.subscription.findMany({ where: { status: { in: ["ACTIVE", "PAST_DUE"] } }, select: { chargedAmountCents: true, interval: true, cancelAtPeriodEnd: true, package: { select: { id: true, name: true, sortOrder: true } } } }),
    prisma.subscription.count({ where: { createdAt: { lt: start }, OR: [{ endedAt: null }, { endedAt: { gte: start } }], status: { not: "PENDING" } } }),
    prisma.subscription.count({ where: { createdAt: { gte: start }, status: { not: "PENDING" } } }),
    prisma.subscription.findMany({ where: { OR: [{ endedAt: { gte: start } }, { cancelledAt: { gte: start } }] }, select: { createdAt: true } }),
    prisma.$queryRaw<{ m: string; cents: unknown }[]>`
      SELECT DATE_FORMAT(createdAt + INTERVAL 2 HOUR, '%Y-%m') AS m, SUM(amountCents - refundedCents) AS cents
      FROM Payment WHERE status <> 'FAILED' AND createdAt >= ${from} GROUP BY m`,
  ]);
  const byMonth = new Map(rows.map((r) => [r.m, Number(r.cents)]));
  const months = Array.from({ length: 12 }, (_, i) => {
    const at = new Date(monthStart(now, i - 11).getTime() + SAST);
    return { at: at.toISOString(), cents: byMonth.get(at.toISOString().slice(0, 7)) ?? 0 };
  });
  const paying = live.filter((s) => !s.cancelAtPeriodEnd);
  const mrr = paying.reduce((n, s) => n + monthlyCents(s.chargedAmountCents, s.interval), 0);
  const tiers = new Map<string, { id: string; name: string; order: number; count: number }>();
  for (const s of live) { const t = tiers.get(s.package.id) ?? { id: s.package.id, name: s.package.name, order: s.package.sortOrder, count: 0 }; t.count++; tiers.set(t.id, t); }
  return {
    mrr, active: live.length, arpu: paying.length ? Math.round(mrr / paying.length) : 0, fresh, cancelled: lost.length,
    // Share of the people who were here at the start of the month and have since left or cancelled.
    churn: startCount ? (lost.filter((s) => s.createdAt < start).length / startCount) * 100 : null,
    months, tiers: [...tiers.values()].sort((a, b) => a.order - b.order),
  };
}

export async function getQueues() {
  const [cars, applications, tickets, gallery, deletions] = await Promise.all([
    prisma.carRequest.count({ where: { status: "PENDING" } }), prisma.whitelistApplication.count({ where: { status: "PENDING" } }), prisma.ticket.count({ where: { status: "OPEN" } }),
    prisma.galleryItem.count({ where: { status: "PENDING" } }), prisma.dataRequest.count({ where: { type: "DELETION", status: "PENDING" } }),
  ]);
  return { cars, applications, tickets, gallery, deletions };
}
export type Queues = Awaited<ReturnType<typeof getQueues>>;

export interface CronRun { at: string; ok: boolean; ms: number; report?: Record<string, number>; error?: string }
export const getLastCron = () => getSystemValue<CronRun>("lastCron");

/** What is still missing before real players can use the site. */
export async function getLaunchList() {
  const [s, roles, samplePosts] = await Promise.all([getSettings(), prisma.package.count({ where: { archivedAt: null, visible: true, discordRoleId: null } }), prisma.newsPost.count({ where: { authorId: null } })]);
  const gateway = s.billing.provider === "env" ? env.PAYMENT_PROVIDER : s.billing.provider;
  const list: { title: string; help: string; href?: string; done: boolean }[] = [
    { title: "Discord sign-in", help: "Add AUTH_DISCORD_ID and AUTH_DISCORD_SECRET on the server. Players cannot sign in without them.", done: discordLoginEnabled() },
    { title: "Real payments", help: gateway === "mock" ? "The shop uses the test gateway. Add PayFast or Paystack keys, then pick it under Payments." : "", href: "/dashboard/settings?tab=billing", done: gateway !== "mock" },
    { title: "Discord bot", help: "Add DISCORD_BOT_TOKEN and DISCORD_GUILD_ID so subscribers get their roles.", done: botConfigured() },
    { title: "Discord role for each package", help: `${roles} ${roles === 1 ? "package has" : "packages have"} no role ID.`, href: "/dashboard/packages", done: roles === 0 },
    { title: "Server address and Discord invite", help: "Players need both to join.", href: "/dashboard/settings?tab=server", done: Boolean((s.server.address || s.server.cfxCode || env.FIVEM_SERVER_ADDRESS) && s.discord.inviteUrl) },
    { title: "Email", help: "Add RESEND_API_KEY or your SMTP details. Until then emails are only saved on the server.", done: Boolean(env.RESEND_API_KEY || env.SMTP_HOST) },
    { title: "Game server and nightly job keys", help: "Set SERVER_API_KEY and CRON_SECRET on the server.", done: Boolean(env.SERVER_API_KEY && env.CRON_SECRET) },
    { title: "Your own news", help: `${samplePosts} example ${samplePosts === 1 ? "post is" : "posts are"} still on the site.`, href: "/dashboard/news", done: samplePosts === 0 },
    { title: "POPIA information officer", help: "Add the name and email address the privacy policy must show.", href: "/dashboard/settings?tab=legal", done: Boolean(s.legal.informationOfficer && s.legal.informationOfficerEmail) },
  ];
  return list;
}

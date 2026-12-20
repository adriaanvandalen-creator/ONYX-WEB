import "server-only";
import type { ApplicationStatus, User } from "@prisma/client";
import { applicationUpdate } from "@/emails/templates";
import { audit } from "./audit";
import { postEmbed, sendDm } from "./discord";
import { runEffects } from "./effects";
import { emailTransport, sendEmail } from "./email";
import { env } from "./env";
import { AppError } from "./errors";
import { prisma } from "./prisma";
import { discordWay, type DiscordWay } from "./whitelist-invite";
import { QUESTION_LABELS, type ApplicationAnswers } from "./validation/public";

/** Saves an application, or resubmits one that staff sent back. One open application per player. */
export async function submitApplication(user: User, answers: ApplicationAnswers, ip?: string) {
  const app = await prisma.$transaction(async (tx) => {
    // Locking the player's row means a double click cannot create two applications.
    await tx.$queryRaw`SELECT id FROM User WHERE id = ${user.id} FOR UPDATE`;
    const open = await tx.whitelistApplication.findFirst({ where: { userId: user.id, status: { in: ["PENDING", "CHANGES_REQUESTED", "APPROVED"] } }, orderBy: { createdAt: "desc" } });
    if (open?.status === "PENDING") throw new AppError("CONFLICT", "Your application is already with staff.");
    if (open?.status === "APPROVED" || user.whitelisted) throw new AppError("CONFLICT", "You are already whitelisted.");
    const saved = open
      ? await tx.whitelistApplication.update({ where: { id: open.id }, data: { answers, status: "PENDING", reviewedAt: null } })
      : await tx.whitelistApplication.create({ data: { userId: user.id, answers } });
    await audit({ actor: user, action: open ? "application.resubmitted" : "application.submitted", entity: "WhitelistApplication", entityId: saved.id, ip }, tx);
    return saved;
  });
  await runEffects([
    { name: "email.application", run: () => sendEmail({ to: user.email, ...applicationUpdate({ appUrl: env.APP_URL, name: user.name ?? "there", status: "PENDING", note: null }) }) },
    { name: "discord.application", run: () => postEmbed("staff", { title: `Whitelist application: ${answers.characterName}`, url: `${env.APP_URL}/dashboard/applications/${app.id}`, fields: (["discord", "age", "hours", "foundUs"] as const).map((k) => ({ name: QUESTION_LABELS[k], value: String(answers[k]) })) }) },
  ]);
  return app;
}

/** Tells a player about a decision. On approval the message carries their Discord invite. Returns where it arrived. */
async function tellPlayer(user: User, status: Exclude<ApplicationStatus, "PENDING">, note: string | null, way: DiscordWay | null) {
  const invite = way?.state === "invite" ? way : null;
  const mail = applicationUpdate({ appUrl: env.APP_URL, name: user.name ?? "there", status, note, invite: invite && { url: invite.url, personal: invite.personal } });
  const sent = { email: false, dm: false };
  await runEffects([
    { name: "email.application", run: async () => { sent.email = (await sendEmail({ to: user.email, ...mail })) && emailTransport() !== "outbox"; } },
    { name: "discord.dm", run: async () => { sent.dm = await sendDm(user.discordId, { title: mail.subject, description: note ?? undefined, url: `${env.APP_URL}/apply` }, invite ? `Join our Discord: ${invite.url}` : undefined); } },
  ]);
  return sent;
}

/** One sentence for staff about what happened to the invite. */
function inviteReport(way: DiscordWay, sent: { email: boolean; dm: boolean }) {
  if (way.state === "member") return "They are in your Discord already.";
  if (way.state === "none") return "There was no Discord invite to send. Connect the bot, or add an invite link under Settings, Server and Discord.";
  const by = [sent.email && "email", sent.dm && "Discord message"].filter(Boolean).join(" and ");
  return by ? `Their Discord invite went out by ${by}.` : `Their Discord invite is waiting for them on the website, on their application page. ${emailTransport() === "outbox" ? "It was not emailed because email is not set up yet." : "Emailing it did not work. Check their email address."}`;
}

/** Makes or reuses the invite of somebody who was approved before, and sends it once more. */
export async function resendInvite(id: string, actor: User, ip?: string) {
  const app = await prisma.whitelistApplication.findUnique({ where: { id }, include: { user: true } });
  if (!app) throw new AppError("NOT_FOUND", "Application not found.");
  if (app.status !== "APPROVED" || !app.user.whitelisted) throw new AppError("CONFLICT", "Only approved players get an invite.");
  const way = await discordWay(app.user);
  const sent = way.state === "invite" ? await tellPlayer(app.user, "APPROVED", app.reviewNote, way) : { email: false, dm: false };
  await audit({ actor, action: "application.invite", entity: "WhitelistApplication", entityId: id, after: { result: way.state, ...sent }, ip });
  return inviteReport(way, sent);
}

/** Staff decision. Approval whitelists the player, invites them to Discord and gives the whitelist role when one is set. */
export async function reviewApplication(id: string, to: Exclude<ApplicationStatus, "PENDING">, opts: { note?: string; score?: number | null; actor: User; ip?: string }) {
  if (to === "CHANGES_REQUESTED" && !opts.note?.trim()) throw new AppError("VALIDATION", "Tell the player what to change.", { note: "Say what needs to change" });
  const { app, user } = await prisma.$transaction(async (tx) => {
    const before = await tx.whitelistApplication.findUnique({ where: { id }, include: { user: true } });
    if (!before) throw new AppError("NOT_FOUND", "Application not found.");
    const claimed = await tx.whitelistApplication.updateMany({ where: { id, status: "PENDING" }, data: { status: to, reviewNote: opts.note?.trim() || null, ...(opts.score === undefined ? {} : { score: opts.score }), reviewerId: opts.actor.id, reviewedAt: new Date() } });
    if (!claimed.count) throw new AppError("CONFLICT", "This application has already been handled.");
    if (to === "APPROVED") await tx.user.update({ where: { id: before.userId }, data: { whitelisted: true } });
    await audit({ actor: opts.actor, action: `application.${to.toLowerCase()}`, entity: "WhitelistApplication", entityId: id, before: { status: before.status }, after: { status: to, note: opts.note, score: opts.score }, ip: opts.ip }, tx);
    return { app: before, user: before.user };
  });
  const way = to === "APPROVED" ? await discordWay(user) : null;
  const sent = await tellPlayer(user, to, opts.note?.trim() || null, way);
  return { app, report: way && inviteReport(way, sent) };
}

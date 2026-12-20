import "server-only";
import type { User } from "@prisma/client";
import { deletionRequest } from "@/emails/templates";
import { audit } from "./audit";
import { postEmbed } from "./discord";
import { runEffects } from "./effects";
import { sendEmail } from "./email";
import { env } from "./env";
import { AppError } from "./errors";
import { prisma } from "./prisma";
import { deleteObject } from "./storage";
import { cancelSubscription } from "./subscriptions/service";

/** Everything we hold about one person, in plain JSON. Secrets and staff-only notes stay out. */
export async function exportUser(user: User) {
  const where = { userId: user.id };
  const [subscriptions, orders, payments, invoices, carRequests, applications, tickets, gallery, requests, uploads] = await Promise.all([
    prisma.subscription.findMany({ where, include: { package: { select: { name: true } } } }),
    prisma.order.findMany({ where, select: { reference: true, status: true, amountCents: true, discountCents: true, currency: true, termsAcceptedAt: true, createdAt: true, package: { select: { name: true } } } }),
    prisma.payment.findMany({ where, select: { provider: true, providerRef: true, amountCents: true, refundedCents: true, currency: true, status: true, createdAt: true } }),
    prisma.invoice.findMany({ where, select: { number: true, description: true, subtotalCents: true, vatCents: true, totalCents: true, currency: true, buyerName: true, buyerEmail: true, issuedAt: true } }),
    prisma.carRequest.findMany({ where, select: { carName: true, referenceUrl: true, notes: true, status: true, staffNote: true, createdAt: true, events: { select: { status: true, note: true, createdAt: true } } } }),
    prisma.whitelistApplication.findMany({ where, select: { answers: true, status: true, reviewNote: true, createdAt: true, reviewedAt: true } }),
    prisma.ticket.findMany({ where, select: { number: true, category: true, subject: true, status: true, createdAt: true, messages: { where: { internal: false }, select: { authorName: true, fromStaff: true, body: true, createdAt: true } } } }),
    prisma.galleryItem.findMany({ where, select: { title: true, category: true, status: true, createdAt: true } }),
    prisma.dataRequest.findMany({ where, select: { type: true, status: true, createdAt: true, completedAt: true } }),
    prisma.upload.findMany({ where, select: { purpose: true, mime: true, size: true, createdAt: true } }),
  ]);
  const { id, name, email, discordId, discordTag, fivemIdentifier, steamHex, licenseId, role, whitelisted, bannedFromStore, banReason, emailNews, emailUpdates, createdAt } = user;
  return {
    exportedAt: new Date().toISOString(),
    amountsAre: "ZAR cents",
    profile: { id, name, email, discordId, discordTag, fivemIdentifier, steamHex, licenseId, role, whitelisted, bannedFromStore, banReason, emailNews, emailUpdates, createdAt },
    subscriptions: subscriptions.map((s) => ({ package: s.package.name, status: s.status, chargedAmountCents: s.chargedAmountCents, interval: s.interval, currentPeriodStart: s.currentPeriodStart, currentPeriodEnd: s.currentPeriodEnd, cancelReason: s.cancelReason, carsAllowance: s.carsAllowance, carsUsed: s.carsUsed, createdAt: s.createdAt, endedAt: s.endedAt })),
    orders, payments, invoices, carRequests, applications, tickets, gallery, uploads, privacyRequests: requests,
  };
}

export async function requestDeletion(user: User, reason: string | undefined, ip?: string) {
  if (await prisma.dataRequest.findFirst({ where: { userId: user.id, type: "DELETION", status: "PENDING" } })) throw new AppError("CONFLICT", "We already have your deletion request.");
  const req = await prisma.dataRequest.create({ data: { userId: user.id, type: "DELETION", reason: reason || null } });
  await audit({ actor: user, action: "privacy.deletion_requested", entity: "User", entityId: user.id, ip });
  await runEffects([
    { name: "email.deletion", run: () => sendEmail({ to: user.email, ...deletionRequest({ appUrl: env.APP_URL, name: user.name ?? "there", done: false }) }) },
    { name: "discord.deletion", run: () => postEmbed("staff", { title: "Account deletion request", description: "Handle it within 30 days.", url: `${env.APP_URL}/dashboard/players/${user.id}` }) },
  ]);
  return req;
}

/**
 * Carries out a deletion. Personal details go, invoices and payments stay for
 * five years as tax law requires, tied to an account that no longer names anyone.
 */
export async function eraseUser(userId: string, actor: User, ip?: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.anonymisedAt) throw new AppError("NOT_FOUND", "That account no longer exists.");
  if (user.role !== "PLAYER") throw new AppError("CONFLICT", "Remove this person's staff role first.");
  for (const s of await prisma.subscription.findMany({ where: { userId, status: { in: ["ACTIVE", "PAST_DUE", "PENDING"] }, endedAt: null } })) await cancelSubscription(s.id, { reason: "Account deleted", immediately: true, actor, ip });
  const files = await prisma.upload.findMany({ where: { userId } });
  await prisma.$transaction([
    prisma.account.deleteMany({ where: { userId } }),
    prisma.session.deleteMany({ where: { userId } }),
    prisma.linkCode.deleteMany({ where: { userId } }),
    prisma.whitelistApplication.deleteMany({ where: { userId } }),
    prisma.ticket.deleteMany({ where: { userId } }),
    prisma.ticketMessage.updateMany({ where: { authorId: userId }, data: { authorName: "Deleted player" } }),
    prisma.galleryItem.deleteMany({ where: { userId } }),
    prisma.carRequest.updateMany({ where: { userId }, data: { notes: null, imageUrls: [], referenceUrl: null } }),
    prisma.upload.deleteMany({ where: { userId } }),
    prisma.user.update({ where: { id: userId }, data: { name: "Deleted player", email: null, image: null, discordId: null, discordTag: null, fivemIdentifier: null, steamHex: null, licenseId: null, passwordHash: null, staffNotes: null, banReason: null, emailNews: false, emailUpdates: false, whitelisted: false, discordInvite: null, discordInviteExpires: null, anonymisedAt: new Date() } }),
    prisma.dataRequest.updateMany({ where: { userId, type: "DELETION", status: "PENDING" }, data: { status: "COMPLETED", completedAt: new Date() } }),
    audit({ actor, action: "privacy.account_erased", entity: "User", entityId: userId, ip }),
  ]);
  await runEffects([
    ...files.map((f) => ({ name: "storage.delete", run: () => deleteObject(`media:${f.key}`) })),
    { name: "email.deletion", run: () => sendEmail({ to: user.email, ...deletionRequest({ appUrl: env.APP_URL, name: user.name ?? "there", done: true }) }) },
  ]);
}

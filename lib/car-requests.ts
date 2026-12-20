import "server-only";
import type { CarRequestStatus, User } from "@prisma/client";
import { carRequestUpdate } from "@/emails/templates";
import { audit } from "./audit";
import { postEmbed, sendDm } from "./discord";
import { runEffects } from "./effects";
import { sendEmail } from "./email";
import { env } from "./env";
import { AppError } from "./errors";
import { prisma } from "./prisma";
import { assertOwnUploads } from "./storage";
import { CAR_TRANSITIONS, addMonths, allowanceDelta, allowanceReset } from "./subscriptions/logic";
import { currentSubscription } from "./subscriptions/service";

const cycleStart = (s: { allowanceResetAt: Date; anchorDay: number }) => addMonths(s.allowanceResetAt, -1, s.anchorDay);

export async function submitCarRequest(user: User, input: { carName: string; referenceUrl?: string; imageUrls: string[]; notes?: string }) {
  if (user.bannedFromStore) throw new AppError("FORBIDDEN", "Your store access is blocked. Open a support ticket if you think this is a mistake.");
  await assertOwnUploads(input.imageUrls, user.id);
  const sub = await currentSubscription(user.id);
  if (!sub) throw new AppError("FORBIDDEN", "Car requests come with a Royalty Package. Pick one to get started.");
  const perks = sub.package.perks.map((p) => p.label.toLowerCase());
  const req = await prisma.$transaction(async (tx) => {
    const due = allowanceReset(sub, new Date());
    if (due) await tx.subscription.updateMany({ where: { id: sub.id, allowanceResetAt: sub.allowanceResetAt }, data: { carsUsed: 0, carsAllowance: sub.package.carsPerMonth, allowanceResetAt: due } });
    // Conditional update: two tabs submitting at once cannot both take the last slot.
    const took = await tx.$executeRaw`UPDATE Subscription SET carsUsed = carsUsed + 1 WHERE id = ${sub.id} AND carsUsed < carsAllowance`;
    if (!took) throw new AppError("CONFLICT", "You have used all your car requests for this month.");
    const fresh = await tx.subscription.findUniqueOrThrow({ where: { id: sub.id } });
    return tx.carRequest.create({
      data: { userId: user.id, subscriptionId: sub.id, carName: input.carName, referenceUrl: input.referenceUrl || null, imageUrls: input.imageUrls, notes: input.notes || null, priority: perks.some((p) => p.includes("priority car")), cycleStart: cycleStart(fresh), events: { create: { status: "PENDING", actorId: user.id } } },
    });
  });
  await runEffects([
    { name: "email.car", run: () => sendEmail({ to: user.emailUpdates ? user.email : null, ...carRequestUpdate({ appUrl: env.APP_URL, name: user.name ?? "there", car: req.carName, status: "PENDING", note: null }) }) },
    { name: "discord.car", run: () => postEmbed("staff", { title: `Car request: ${req.carName}`, url: `${env.APP_URL}/dashboard/car-requests`, fields: [{ name: "Player", value: user.discordTag ?? user.name ?? "-" }, { name: "Tier", value: sub.package.name }, { name: "Priority", value: req.priority ? "Yes" : "No" }], description: req.notes ?? undefined }) },
  ]);
  return req;
}

/** Moves a request through the queue, keeping the monthly allowance in step. */
export async function moveCarRequest(id: string, to: CarRequestStatus, opts: { note?: string; actor: User; ip?: string }) {
  const { req, user } = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM CarRequest WHERE id = ${id} FOR UPDATE`;
    const req = await tx.carRequest.findUnique({ where: { id }, include: { subscription: true, user: true } });
    if (!req) throw new AppError("NOT_FOUND", "Car request not found.");
    if (!CAR_TRANSITIONS[req.status].includes(to)) throw new AppError("CONFLICT", `A ${req.status.toLowerCase()} request cannot move to ${to.toLowerCase()}.`);
    const sameCycle = cycleStart(req.subscription).getTime() === req.cycleStart.getTime();
    const delta = allowanceDelta(req.status, to, sameCycle);
    if (delta === -1) await tx.$executeRaw`UPDATE Subscription SET carsUsed = GREATEST(0, carsUsed - 1) WHERE id = ${req.subscriptionId}`;
    if (delta === 1) {
      const took = await tx.$executeRaw`UPDATE Subscription SET carsUsed = carsUsed + 1 WHERE id = ${req.subscriptionId} AND carsUsed < carsAllowance`;
      if (!took) throw new AppError("CONFLICT", "The player has already used that request on another car.");
    }
    const updated = await tx.carRequest.update({ where: { id }, data: { status: to, staffNote: opts.note || req.staffNote, handledById: opts.actor.id, events: { create: { status: to, note: opts.note || null, actorId: opts.actor.id } } } });
    await audit({ actor: opts.actor, action: `car.${to.toLowerCase()}`, entity: "CarRequest", entityId: id, before: { status: req.status }, after: { status: to, note: opts.note, allowance: delta }, ip: opts.ip }, tx);
    return { req: updated, user: req.user };
  });
  const m = carRequestUpdate({ appUrl: env.APP_URL, name: user.name ?? "there", car: req.carName, status: to, note: opts.note ?? null });
  await runEffects([
    { name: "email.car", run: () => sendEmail({ to: user.emailUpdates ? user.email : null, ...m }) },
    { name: "discord.dm", run: () => sendDm(user.discordId, { title: m.subject, description: opts.note, url: `${env.APP_URL}/account?tab=cars` }) },
  ]);
  return req;
}

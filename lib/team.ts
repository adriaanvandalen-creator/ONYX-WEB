import "server-only";
import type { Prisma, Role, User } from "@prisma/client";
import { audit } from "./audit";
import { env } from "./env";
import { AppError } from "./errors";
import { asList } from "./lists";
import { cleanAccess } from "./permissions";
import { prisma } from "./prisma";
import type { AccessInput } from "./validation/dashboard";

type Access = { role: Role; customAccess: boolean; accessKeys: string[] };

/** Only owners decide who gets into the dashboard, so nobody can hand themselves more access. */
export function assertOwner(user: User) {
  if (user.role !== "OWNER") throw new AppError("FORBIDDEN", "Only an owner can change who has access.");
}

/** Somebody with their own list ranks as Support, so the list is the only thing that opens doors for them. */
function toAccess(input: AccessInput): Access {
  if (input.access !== "CUSTOM") return { role: input.access, customAccess: false, accessKeys: [] };
  const accessKeys = cleanAccess(input.keys);
  if (!accessKeys.length) throw new AppError("VALIDATION", "Tick at least one page.", { keys: "Tick at least one page" });
  return { role: "SUPPORT", customAccess: true, accessKeys };
}
const only = (u: Omit<Access, "accessKeys"> & { accessKeys: unknown }): Access => ({ role: u.role, customAccess: u.customAccess, accessKeys: asList(u.accessKeys) });
export const NO_ACCESS: Access = { role: "PLAYER", customAccess: false, accessKeys: [] };

async function apply(actor: User, target: User, next: Access, ip?: string) {
  if (target.anonymisedAt) throw new AppError("NOT_FOUND", "That account no longer exists.");
  if (target.id === actor.id) throw new AppError("CONFLICT", "You cannot change your own access. Ask another owner.");
  // These owners get their role back at every sign-in, so removing them here would not last.
  if (next.role !== "OWNER" && target.discordId && env.OWNER_DISCORD_IDS.includes(target.discordId)) throw new AppError("CONFLICT", "This owner is listed in OWNER_DISCORD_IDS on the server. Take their ID out there first.");
  await prisma.$transaction([
    prisma.user.update({ where: { id: target.id }, data: next }),
    audit({ actor, action: next.role === "PLAYER" ? "staff.removed" : "staff.access", entity: "User", entityId: target.id, before: only(target), after: { ...next }, ip }),
  ]);
}

export async function setAccess(actor: User, userId: string, input: AccessInput | null, ip?: string) {
  assertOwner(actor);
  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) throw new AppError("NOT_FOUND", "That account no longer exists.");
  await apply(actor, target, input ? toAccess(input) : NO_ACCESS, ip);
}

/**
 * Adds somebody by Discord ID or by the email of their account here. A Discord
 * ID that never signed in yet is kept, and the access starts at their first sign-in.
 * Usernames are not accepted: people rename, and the old name can go to a stranger.
 */
export async function addStaff(actor: User, input: AccessInput & { who: string; label: string }, ip?: string): Promise<"added" | "waiting"> {
  assertOwner(actor);
  const next = toAccess(input), byId = /^\d{15,22}$/.test(input.who);
  const target = await prisma.user.findUnique({ where: byId ? { discordId: input.who } : { email: input.who.toLowerCase() } });
  if (target) { await apply(actor, target, next, ip); return "added"; }
  if (!byId) throw new AppError("VALIDATION", "Nobody with that email has an account here.", { who: "Nobody with this email has signed in yet. Use their Discord user ID instead." });
  const data = { ...next, label: input.label || null };
  await prisma.$transaction(async (tx) => {
    const row = await tx.staffInvite.upsert({ where: { discordId: input.who }, create: { discordId: input.who, ...data }, update: data });
    await audit({ actor, action: "staff.invited", entity: "StaffInvite", entityId: row.id, after: { discordId: input.who, ...data }, ip }, tx);
  });
  return "waiting";
}

export async function removeInvite(actor: User, id: string, ip?: string) {
  assertOwner(actor);
  await prisma.$transaction(async (tx) => {
    const row = await tx.staffInvite.delete({ where: { id } });
    await audit({ actor, action: "staff.invite_removed", entity: "StaffInvite", entityId: id, before: { discordId: row.discordId, label: row.label }, ip }, tx);
  });
}

/** Hands over access that was waiting for this Discord account. Runs at every Discord sign-in. */
export async function claimStaffInvite(tx: Prisma.TransactionClient, user: { id: string; role: Role; name: string | null }, discordId: string) {
  const row = await tx.staffInvite.findUnique({ where: { discordId } });
  if (!row) return;
  await tx.staffInvite.delete({ where: { id: row.id } });
  if (user.role === "OWNER") return;
  await tx.user.update({ where: { id: user.id }, data: only(row) });
  await audit({ actor: null, action: "staff.joined", entity: "User", entityId: user.id, before: { role: user.role }, after: only(row) }, tx);
}

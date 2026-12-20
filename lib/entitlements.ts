import "server-only";
import { randomInt, timingSafeEqual, createHash } from "node:crypto";
import { audit } from "./audit";
import { env } from "./env";
import { AppError } from "./errors";
import { prisma } from "./prisma";
import { buildEntitlement } from "./subscriptions/logic";
import { currentSubscription } from "./subscriptions/service";

/** Constant-time bearer check. Hashing first hides the key's length. */
export function bearerMatches(header: string | null, secret: string | undefined) {
  if (!secret || !header?.startsWith("Bearer ")) return false;
  const h = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(header.slice(7)), h(secret));
}

/** Accepts license:, steam:, discord: and fivem: identifiers, as GetPlayerIdentifiers returns them. */
export function parseIdentifier(raw: string) {
  const m = raw.trim().toLowerCase().match(/^(license2?|steam|discord|fivem):([a-z0-9]{3,64})$/);
  if (!m) return null;
  const field = { license: "licenseId", license2: "licenseId", steam: "steamHex", discord: "discordId", fivem: "fivemIdentifier" }[m[1]] as "licenseId" | "steamHex" | "discordId" | "fivemIdentifier";
  return { field, value: m[2] };
}

export async function getEntitlement(identifier: string) {
  const id = parseIdentifier(identifier);
  if (!id) throw new AppError("BAD_REQUEST", "Use an identifier such as license:abc123, steam:1100001..., discord:123... or fivem:123.");
  const user = await prisma.user.findFirst({ where: { [id.field]: id.value }, select: { id: true } });
  return buildEntitlement(identifier, user ? await currentSubscription(user.id) : null, new Date());
}

// No 0/O, 1/I/L: these get typed into an in-game chat box.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const LINK_MINUTES = 10;

export async function createLinkCode(userId: string) {
  await prisma.linkCode.deleteMany({ where: { userId, consumedAt: null } });
  for (let i = 0; i < 5; i++) {
    const code = Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
    if (await prisma.linkCode.findUnique({ where: { code } })) continue;
    return prisma.linkCode.create({ data: { code, userId, expiresAt: new Date(Date.now() + LINK_MINUTES * 60_000) } });
  }
  throw new AppError("UNAVAILABLE", "Could not create a code. Try again.");
}

export async function consumeLinkCode(code: string, identifiers: string[]) {
  const parsed = identifiers.map(parseIdentifier).filter((x): x is NonNullable<typeof x> => x !== null && x.field !== "discordId");
  if (!parsed.length) throw new AppError("BAD_REQUEST", "Send at least one license:, steam: or fivem: identifier.");
  const data = Object.fromEntries(parsed.map((p) => [p.field, p.value]));
  return prisma.$transaction(async (tx) => {
    const claimed = await tx.linkCode.updateMany({ where: { code: code.toUpperCase(), consumedAt: null, expiresAt: { gt: new Date() } }, data: { consumedAt: new Date() } });
    if (!claimed.count) throw new AppError("NOT_FOUND", "That code is wrong or has expired.");
    const link = await tx.linkCode.findUniqueOrThrow({ where: { code: code.toUpperCase() } });
    const taken = await tx.user.findFirst({ where: { id: { not: link.userId }, OR: parsed.map((p) => ({ [p.field]: p.value })) }, select: { id: true } });
    if (taken) throw new AppError("CONFLICT", "This FiveM account is already linked to another website account.");
    const user = await tx.user.update({ where: { id: link.userId }, data });
    await audit({ actor: user, action: "account.linked", entity: "User", entityId: user.id, after: data }, tx);
    return { linked: true as const, name: user.name, discordId: user.discordId };
  });
}

export const serverKeyOk = (header: string | null) => bearerMatches(header, env.SERVER_API_KEY);
export const cronKeyOk = (header: string | null) => bearerMatches(header, env.CRON_SECRET);

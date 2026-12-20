import "server-only";
import type { User } from "@prisma/client";
import { revalidateTag } from "next/cache";
import { audit } from "../audit";
import { AppError } from "../errors";
import { prisma } from "../prisma";
import type { PackageInput } from "../validation/dashboard";

const toData = ({ price, perks: _perks, ...i }: PackageInput) => ({ ...i, priceCents: price, imageUrl: i.imageUrl || null, accentColor: i.accentColor || null, badgeText: i.badgeText || null, discordRoleId: i.discordRoleId || null });
const perksOf = (i: PackageInput) => i.perks.map((p, sortOrder) => ({ ...p, sortOrder }));
const include = { perks: { orderBy: { sortOrder: "asc" } } } as const;

export async function createPackage(input: PackageInput, user: User, ip?: string) {
  const row = await prisma.$transaction(async (tx) => {
    const sortOrder = ((await tx.package.aggregate({ _max: { sortOrder: true } }))._max.sortOrder ?? -1) + 1;
    const pkg = await tx.package.create({ data: { ...toData(input), sortOrder, perks: { create: perksOf(input) } }, include });
    await audit({ actor: user, action: "package.created", entity: "Package", entityId: pkg.id, after: pkg, ip }, tx);
    return pkg;
  });
  revalidateTag("packages");
  return { id: row.id };
}

/** Saves the package only. Subscriptions hold their own price, so nobody's payment changes here. */
export async function updatePackage(id: string, input: PackageInput, user: User, ip?: string) {
  await prisma.$transaction(async (tx) => {
    const before = await tx.package.findUnique({ where: { id }, include });
    if (!before) throw new AppError("NOT_FOUND", "That package no longer exists.");
    await tx.perk.deleteMany({ where: { packageId: id } });
    const after = await tx.package.update({ where: { id }, data: { ...toData(input), perks: { create: perksOf(input) } }, include });
    await audit({ actor: user, action: before.priceCents !== after.priceCents ? "package.price_changed" : "package.updated", entity: "Package", entityId: id, before, after, ip }, tx);
  });
  revalidateTag("packages");
}

/** A package somebody has bought is archived, so invoices and history keep their name. */
export async function removePackage(id: string, user: User, ip?: string) {
  const archived = await prisma.$transaction(async (tx) => {
    const pkg = await tx.package.findUnique({ where: { id }, include: { ...include, _count: { select: { orders: true, subscriptions: true } } } });
    if (!pkg) throw new AppError("NOT_FOUND", "That package no longer exists.");
    const keep = pkg._count.orders + pkg._count.subscriptions > 0;
    if (keep) await tx.package.update({ where: { id }, data: { archivedAt: new Date(), visible: false } });
    else await tx.package.delete({ where: { id } });
    await audit({ actor: user, action: keep ? "package.archived" : "package.deleted", entity: "Package", entityId: id, before: pkg, ip }, tx);
    return keep;
  });
  revalidateTag("packages");
  return { archived };
}

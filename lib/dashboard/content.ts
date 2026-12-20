import "server-only";
import type { User } from "@prisma/client";
import { revalidateTag } from "next/cache";
import type { z } from "zod";
import { validate } from "../api";
import { audit } from "../audit";
import { AppError } from "../errors";
import { fromSastInput, parseZAR } from "../format";
import type { PermissionKey } from "../permissions";
import { prisma, type Tx } from "../prisma";
import { hasPermission } from "../session";
import { setSystemValue } from "../settings";
import { faqSchema, featureSchema, galleryEditSchema, newsCategorySchema, promoSchema, ruleCategorySchema, ruleSchema, staffSchema } from "../validation/dashboard";
import { slugify } from "../utils";

/* eslint-disable @typescript-eslint/no-explicit-any -- one code path drives several Prisma models. */
interface Content {
  entity: string;
  permission: PermissionKey;
  tag?: string;
  schema: z.ZodTypeAny;
  model: (tx: Tx) => any;
  /** Turns validated input into Prisma data. */
  data?: (input: any, mode: "create" | "update", tx: Tx) => Promise<any> | any;
  /** Can be put in order by dragging. */
  ordered?: boolean;
  /** Which siblings a new item is placed after. */
  siblings?: (input: any) => object;
  beforeDelete?: (id: string, tx: Tx) => Promise<void>;
  after?: () => Promise<void>;
}

async function uniqueSlug(title: string, taken: (slug: string) => Promise<boolean>) {
  const base = slugify(title) || "item";
  for (let i = 0; i < 50; i++) { const s = i ? `${base}-${i + 1}` : base; if (!(await taken(s))) return s; }
  throw new AppError("CONFLICT", "Pick another name.");
}
const nullable = (o: Record<string, any>, keys: string[]) => ({ ...o, ...Object.fromEntries(keys.map((k) => [k, o[k] || null])) });
const rulesChanged = () => setSystemValue("rulesUpdatedAt", new Date().toISOString());

export const CONTENT: Record<string, Content> = {
  staff: { entity: "StaffMember", permission: "canManageContent", tag: "staff", schema: staffSchema, model: (t) => t.staffMember, data: (i) => nullable(i, ["avatarUrl", "discordTag"]), ordered: true },
  features: { entity: "Feature", permission: "canManageContent", tag: "features", schema: featureSchema, model: (t) => t.feature, data: (i) => nullable(i, ["imageUrl"]), ordered: true },
  faqs: { entity: "Faq", permission: "canManageContent", tag: "faqs", schema: faqSchema, model: (t) => t.faq, ordered: true, siblings: (i) => ({ section: i.section }) },
  gallery: {
    entity: "GalleryItem", permission: "canManageGallery", tag: "gallery", schema: galleryEditSchema, model: (t) => t.galleryItem, ordered: true,
    data: async (i, mode, tx) => {
      const file = i.imageUrl.startsWith("media:") ? await tx.upload.findUnique({ where: { key: i.imageUrl.slice(6) } }) : null;
      return { ...i, credit: i.credit || null, ...(file?.width ? { width: file.width, height: file.height } : {}), ...(mode === "create" ? { status: "APPROVED" } : {}) };
    },
  },
  "rule-categories": {
    entity: "RuleCategory", permission: "canEditRules", tag: "rules", schema: ruleCategorySchema, model: (t) => t.ruleCategory, ordered: true, after: rulesChanged,
    data: async (i, mode, tx) => (mode === "create" ? { ...i, slug: await uniqueSlug(i.title, async (slug) => Boolean(await tx.ruleCategory.findUnique({ where: { slug } }))) } : i),
  },
  rules: { entity: "Rule", permission: "canEditRules", tag: "rules", schema: ruleSchema, model: (t) => t.rule, ordered: true, siblings: (i) => ({ categoryId: i.categoryId }), after: rulesChanged },
  "news-categories": {
    entity: "NewsCategory", permission: "canPublishNews", tag: "news", schema: newsCategorySchema, model: (t) => t.newsCategory, ordered: true,
    data: async (i, mode, tx) => (mode === "create" ? { ...i, slug: await uniqueSlug(i.name, async (slug) => Boolean(await tx.newsCategory.findUnique({ where: { slug } }))) } : i),
    beforeDelete: async (id, tx) => { if (await tx.newsPost.count({ where: { categoryId: id } })) throw new AppError("CONFLICT", "Move the posts in this category somewhere else first."); },
  },
  promos: {
    entity: "PromoCode", permission: "canManagePromos", schema: promoSchema, model: (t) => t.promoCode,
    data: ({ value, packageIds, startsAt, expiresAt, ...i }, mode) => ({
      ...i, discountValue: i.discountType === "PERCENT" ? Number(value) : parseZAR(value),
      startsAt: startsAt ? fromSastInput(startsAt) : null, expiresAt: expiresAt ? fromSastInput(expiresAt) : null,
      packages: { [mode === "create" ? "connect" : "set"]: packageIds.map((id: string) => ({ id })) },
    }),
    beforeDelete: async (id, tx) => { if (await tx.order.count({ where: { promoCodeId: id } })) throw new AppError("CONFLICT", "This code has been used, so it stays in the records. Switch it off instead."); },
  },
};

async function open(key: string, user: User) {
  const c = Object.hasOwn(CONTENT, key) ? CONTENT[key] : undefined;
  if (!c) throw new AppError("NOT_FOUND", "Not found.");
  if (!(await hasPermission(user, c.permission))) throw new AppError("FORBIDDEN", "You do not have access to that.");
  return c;
}
const done = async (c: Content) => { await c.after?.(); if (c.tag) revalidateTag(c.tag); };

export async function createContent(key: string, body: unknown, user: User, ip?: string) {
  const c = await open(key, user), input = validate(c.schema, body);
  const row = await prisma.$transaction(async (tx) => {
    const data = c.data ? await c.data(input, "create", tx) : input;
    if (c.ordered) data.sortOrder = ((await c.model(tx).aggregate({ _max: { sortOrder: true }, where: c.siblings?.(input) }))._max.sortOrder ?? -1) + 1;
    const created = await c.model(tx).create({ data });
    await audit({ actor: user, action: `${c.entity}.created`, entity: c.entity, entityId: created.id, after: created, ip }, tx);
    return created;
  });
  await done(c);
  return { id: row.id as string };
}

export async function updateContent(key: string, id: string, body: unknown, user: User, ip?: string) {
  const c = await open(key, user), input = validate(c.schema, body);
  await prisma.$transaction(async (tx) => {
    const before = await c.model(tx).findUnique({ where: { id } });
    if (!before) throw new AppError("NOT_FOUND", "That item no longer exists.");
    const after = await c.model(tx).update({ where: { id }, data: c.data ? await c.data(input, "update", tx) : input });
    await audit({ actor: user, action: `${c.entity}.updated`, entity: c.entity, entityId: id, before, after, ip }, tx);
  });
  await done(c);
}

export async function deleteContent(key: string, id: string, user: User, ip?: string) {
  const c = await open(key, user);
  await prisma.$transaction(async (tx) => {
    const before = await c.model(tx).findUnique({ where: { id } });
    if (!before) throw new AppError("NOT_FOUND", "That item no longer exists.");
    await c.beforeDelete?.(id, tx);
    await c.model(tx).delete({ where: { id } });
    await audit({ actor: user, action: `${c.entity}.deleted`, entity: c.entity, entityId: id, before, ip }, tx);
  });
  await done(c);
}

export async function orderContent(key: string, ids: string[], user: User, ip?: string) {
  const c = await open(key, user);
  if (!c.ordered) throw new AppError("BAD_REQUEST", "These items cannot be put in order.");
  await prisma.$transaction(async (tx) => {
    for (const [sortOrder, id] of ids.entries()) await c.model(tx).updateMany({ where: { id }, data: { sortOrder } });
    await audit({ actor: user, action: `${c.entity}.reordered`, entity: c.entity, after: { order: ids }, ip }, tx);
  });
  await done(c);
}

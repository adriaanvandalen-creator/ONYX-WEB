import { z } from "zod";
import { parseZAR } from "../format";
import { CANCEL_REASONS, GALLERY_CATEGORIES } from "./public";

/** Shapes for everything staff can save. Forms and API routes share them. */

const line = (max: number, min = 1, message = "Required") => z.string().trim().min(min, message).max(max, `Keep it under ${max} characters`);
const optional = (max: number) => z.string().trim().max(max, `Keep it under ${max} characters`).optional().default("");
const snowflake = z.union([z.literal(""), z.string().trim().regex(/^\d{15,22}$/, "Discord IDs are 15 to 22 digits")]).optional().default("");
/** An upload made here, or a picture that ships with the site. */
export const imageRef = z.union([z.literal(""), z.string().regex(/^(?:media:[\w-]+\/[\w-]+\.webp|\/(?:photos|brand)\/[\w.-]+)$/, "Upload the image again")]);
const emptyToNull = (v: unknown) => (v === "" || v === undefined ? null : v);
export const slugSchema = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use small letters, numbers and dashes").max(80);
const money = z.union([z.string(), z.number()]).transform((v, ctx) => {
  const cents = parseZAR(v);
  if (cents === null) { ctx.addIssue({ code: "custom", message: "Enter an amount such as 250.00" }); return z.NEVER; }
  return cents;
});
/** A date typed as South African time. */
const sastDate = z.preprocess(emptyToNull, z.string().regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?/, "Pick a date").nullable());

export const ICON_KEYS = ["gem", "crown", "shield", "zap", "badge", "calendar", "home", "car", "message", "building", "siren", "swords", "truck", "coins", "flame", "star", "users", "wrench", "award"] as const;

export const packageSchema = z.object({
  name: line(40), slug: slugSchema, subtitle: line(80), description: optional(1000), entitlementText: line(160), imageUrl: imageRef.default(""),
  price: money.refine((c) => c >= 500, "The gateways need at least R5.00"),
  interval: z.enum(["MONTHLY", "QUARTERLY", "YEARLY"]),
  carsPerMonth: z.coerce.number().int().min(0).max(50),
  walkInMlo: z.boolean(), priorityQueue: z.boolean(),
  crownStyle: z.enum(["SILVER", "PLATINUM", "GOLD"]),
  accentColor: z.union([z.literal(""), z.string().regex(/^#[0-9a-f]{6}$/i, "Use a colour such as #e3b04b")]).default(""),
  badgeText: optional(24), featured: z.boolean(), visible: z.boolean(),
  stockLimit: z.preprocess(emptyToNull, z.coerce.number().int().min(0).max(100_000).nullable()),
  discordRoleId: snowflake,
  perks: z.array(z.object({ label: line(80), icon: z.enum(ICON_KEYS) })).max(20),
});
export type PackageInput = z.infer<typeof packageSchema>;

export const staffSchema = z.object({ name: line(60), roleTitle: line(60), tier: z.enum(["OWNER", "ADMIN", "MODERATOR", "SUPPORT"]), avatarUrl: imageRef.default(""), discordTag: optional(60), bio: optional(400), visible: z.boolean() });
export const featureSchema = z.object({ title: line(60), body: line(600), icon: z.enum(ICON_KEYS), imageUrl: imageRef.default(""), visible: z.boolean() });
export const faqSchema = z.object({ section: z.enum(["packages", "join"]), question: line(160), answer: line(2000), visible: z.boolean() });
export const galleryEditSchema = z.object({ title: line(80), category: z.enum(GALLERY_CATEGORIES), credit: optional(60), imageUrl: imageRef.refine((v) => v !== "", "Choose an image") });
export const ruleCategorySchema = z.object({ title: line(60), intro: optional(200) });
export const ruleSchema = z.object({ categoryId: line(40), title: line(120), body: line(4000), published: z.boolean() });
export const newsCategorySchema = z.object({ name: line(40) });

export const promoSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{3,24}$/, "3 to 24 letters, numbers or dashes"),
  discountType: z.enum(["PERCENT", "FIXED"]), value: z.string().trim().min(1, "Required"), duration: z.enum(["FIRST_PAYMENT", "EVERY_PAYMENT"]),
  maxUses: z.preprocess(emptyToNull, z.coerce.number().int().min(1).max(1_000_000).nullable()),
  startsAt: sastDate, expiresAt: sastDate, active: z.boolean(), packageIds: z.array(z.string().max(40)).max(50).default([]),
}).superRefine((v, ctx) => {
  if (v.discountType === "PERCENT" && !(/^\d{1,3}$/.test(v.value) && Number(v.value) >= 1 && Number(v.value) <= 100)) ctx.addIssue({ code: "custom", path: ["value"], message: "Enter a percentage from 1 to 100" });
  if (v.discountType === "FIXED" && !(parseZAR(v.value) ?? 0)) ctx.addIssue({ code: "custom", path: ["value"], message: "Enter an amount such as 50.00" });
  if (v.startsAt && v.expiresAt && v.startsAt >= v.expiresAt) ctx.addIssue({ code: "custom", path: ["expiresAt"], message: "The end must be after the start" });
});

export const newsSchema = z.object({
  title: line(120), slug: slugSchema, excerpt: optional(300), contentHtml: z.string().max(200_000), coverUrl: imageRef.default(""), categoryId: line(40, 1, "Pick a category"), authorName: line(60),
  tags: z.array(line(30)).max(10), status: z.enum(["DRAFT", "SCHEDULED", "PUBLISHED"]), pinned: z.boolean(), publishedAt: sastDate, seoTitle: optional(70), seoDescription: optional(170),
}).superRefine((v, ctx) => { if (v.status === "SCHEDULED" && !v.publishedAt) ctx.addIssue({ code: "custom", path: ["publishedAt"], message: "Pick when it should go live" }); });

export const subscriptionActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("comp"), days: z.coerce.number().int().min(1, "At least 1 day").max(366, "At most 366 days"), reason: line(300) }),
  z.object({ action: z.literal("cancel"), reason: line(300) }),
  z.object({ action: z.literal("end"), reason: line(300) }),
  z.object({ action: z.literal("migrate") }),
  z.object({ action: z.literal("resend-invoice") }),
  z.object({ action: z.literal("sync-role") }),
  z.object({ action: z.literal("remove-role") }),
]);
export const refundSchema = z.object({ amount: money, reason: line(300), endSubscription: z.boolean().default(false) });
export const carMoveSchema = z.object({ status: z.enum(["PENDING", "APPROVED", "INSTALLED", "REJECTED"]), note: optional(1000) });
export const reviewSchema = z.object({ status: z.enum(["APPROVED", "DENIED", "CHANGES_REQUESTED"]).optional(), note: optional(2000), score: z.preprocess(emptyToNull, z.coerce.number().int().min(0).max(10).nullable()).optional(), staffNotes: z.string().trim().max(4000).optional() });
export const bulkReviewSchema = z.object({ ids: z.array(z.string().max(40)).min(1).max(50), status: z.enum(["APPROVED", "DENIED"]), note: optional(2000) });
export const ticketStaffReplySchema = z.object({ body: line(5000, 1, "Write a message first"), attachment: imageRef.optional().default(""), internal: z.boolean().default(false), status: z.enum(["OPEN", "PENDING", "RESOLVED", "CLOSED"]).optional() });
export const ticketUpdateSchema = z.object({ status: z.enum(["OPEN", "PENDING", "RESOLVED", "CLOSED"]).optional(), assigneeId: z.union([z.literal(""), z.string().max(40)]).optional() });
export const playerActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("ban"), reason: line(300) }),
  z.object({ action: z.literal("unban") }),
  z.object({ action: z.literal("unlink") }),
  z.object({ action: z.literal("notes"), notes: z.string().trim().max(4000) }),
  z.object({ action: z.literal("whitelist"), whitelisted: z.boolean() }),
  z.object({ action: z.literal("role"), role: z.enum(["PLAYER", "SUPPORT", "MODERATOR", "ADMIN", "OWNER"]) }),
  z.object({ action: z.literal("erase") }),
]);
export const galleryReviewSchema = z.object({ status: z.enum(["APPROVED", "REJECTED"]), note: optional(500) });
export const orderSchema = z.object({ ids: z.array(z.string().max(40)).min(1).max(500) });
export const permissionSchema = z.object({ role: z.enum(["ADMIN", "MODERATOR", "SUPPORT"]), key: z.string().max(40), allowed: z.boolean() });
export const accessSchema = z.object({ access: z.enum(["CUSTOM", "SUPPORT", "MODERATOR", "ADMIN", "OWNER"]), keys: z.array(z.string().max(40)).max(40).default([]) });
export type AccessInput = z.infer<typeof accessSchema>;
export const addStaffSchema = accessSchema.extend({ who: z.string().trim().min(1, "Required").max(200).refine((v) => /^\d{15,22}$/.test(v) || z.string().email().safeParse(v).success, "Enter a Discord user ID (15 to 22 digits) or an email address"), label: optional(60) });
export { CANCEL_REASONS };

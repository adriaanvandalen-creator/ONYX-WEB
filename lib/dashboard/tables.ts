import "server-only";
import { Prisma } from "@prisma/client";
import { formatDateTime, formatZAR, fromSastInput } from "../format";
import type { PermissionKey } from "../permissions";
import { prisma } from "../prisma";
import { GALLERY_CATEGORIES, TICKET_CATEGORIES } from "../validation/public";

/**
 * Every dashboard list in one place: its columns, sorting, filters and query.
 * The screen and the CSV export both read from here, so they always agree.
 */
export type Params = Record<string, string | undefined>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- Prisma's own types check each query below.
type Args = { where?: any; orderBy?: any; skip?: number; take?: number };
type Dir = "asc" | "desc";
export interface Column<R> { key: string; label: string; right?: boolean; sort?: (d: Dir) => object; csv: (r: R) => string | number | boolean | null | undefined }
export interface Filter { key: string; label: string; type: "search" | "select" | "date"; options?: [string, string][]; load?: () => Promise<[string, string][]> }
export interface Table<R> { permission: PermissionKey; file: string; columns: Column<R>[]; filters: Filter[]; sort: string; where: (p: Params) => object; find: (a: Args) => Promise<R[]>; count: (where: object) => Promise<number> }
const table = <R>(t: Table<R>) => t;

/** The database compares text without looking at capitals. Columns that do look at them hold small letters or fixed codes. */
const has = (q: string) => ({ contains: q });
const words = (v: string) => v.charAt(0).toUpperCase() + v.slice(1).toLowerCase().replace(/_/g, " ");
const options = (values: readonly string[]): [string, string][] => values.map((v) => [v, words(v)]);
const pick = <T extends string>(v: string | undefined, list: readonly T[]) => (list.includes(v as T) ? (v as T) : undefined);
/** From and to dates are whole days in South African time. */
function range(p: Params) {
  const ok = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? fromSastInput(v) : null);
  const from = ok(p.from), to = ok(p.to);
  return from || to ? { ...(from ? { gte: from } : {}), ...(to ? { lt: new Date(to.getTime() + 86_400_000) } : {}) } : undefined;
}
const DATES: Filter[] = [{ key: "from", label: "From", type: "date" }, { key: "to", label: "To", type: "date" }];
const search = (label: string): Filter => ({ key: "q", label, type: "search" });
const packageOptions = async () => (await prisma.package.findMany({ orderBy: { sortOrder: "asc" }, select: { slug: true, name: true } })).map((p) => [p.slug, p.name] as [string, string]);
const anyUser = (q?: string): Prisma.UserWhereInput | undefined => (q ? { OR: [{ name: has(q) }, { discordTag: has(q) }, { discordId: q }, { email: has(q.toLowerCase()) }, { licenseId: has(q.replace(/^license2?:/, "")) }, { steamHex: has(q.replace(/^steam:/, "")) }, { fivemIdentifier: q.replace(/^fivem:/, "") }] } : undefined);
const who = { select: { id: true, name: true, discordTag: true, email: true } } as const;
const nameOf = (u: { name: string | null; discordTag: string | null; email: string | null }) => u.name ?? u.discordTag ?? u.email ?? "Unknown";

const SUB = ["ACTIVE", "PAST_DUE", "CANCELLED", "EXPIRED", "PENDING"] as const;
const PAY = ["SUCCEEDED", "FAILED", "REFUND_PENDING", "PARTIALLY_REFUNDED", "REFUNDED"] as const;
const CAR = ["PENDING", "APPROVED", "INSTALLED", "REJECTED"] as const;
const APP = ["PENDING", "CHANGES_REQUESTED", "APPROVED", "DENIED"] as const;
const POST = ["DRAFT", "SCHEDULED", "PUBLISHED"] as const;
const MOD = ["PENDING", "APPROVED", "REJECTED"] as const;
const TICKET = ["OPEN", "PENDING", "RESOLVED", "CLOSED"] as const;
const ORDER = ["PENDING", "PAID", "FAILED", "CANCELLED", "REFUNDED"] as const;
const PROVIDERS = ["payfast", "paystack", "mock"] as const;

export const TABLES = {
  subscriptions: table({
    permission: "canManageSubscriptions", file: "subscriptions", sort: "started.desc",
    find: (a) => prisma.subscription.findMany({ ...a, include: { user: who, package: { select: { name: true, slug: true, priceCents: true, discordRoleId: true } } } }),
    count: (where) => prisma.subscription.count({ where }),
    filters: [search("Player name, Discord or email"), { key: "tier", label: "Package", type: "select", load: packageOptions }, { key: "status", label: "Status", type: "select", options: options(SUB) }, ...DATES],
    where: (p) => ({ user: anyUser(p.q), package: p.tier ? { slug: p.tier } : undefined, status: pick(p.status, SUB), createdAt: range(p) }) satisfies Prisma.SubscriptionWhereInput,
    columns: [
      { key: "player", label: "Player", sort: (d) => ({ user: { name: d } }), csv: (r) => nameOf(r.user) },
      { key: "package", label: "Package", sort: (d) => ({ package: { sortOrder: d } }), csv: (r) => r.package.name },
      { key: "status", label: "Status", sort: (d) => ({ status: d }), csv: (r) => r.status },
      { key: "charged", label: "Pays", right: true, sort: (d) => ({ chargedAmountCents: d }), csv: (r) => r.chargedAmountCents / 100 },
      { key: "cars", label: "Cars used", right: true, csv: (r) => `${r.carsUsed}/${r.carsAllowance}` },
      { key: "ends", label: "Renews or ends", sort: (d) => ({ currentPeriodEnd: d }), csv: (r) => formatDateTime(r.currentPeriodEnd) },
      { key: "started", label: "Started", sort: (d) => ({ createdAt: d }), csv: (r) => formatDateTime(r.createdAt) },
    ],
  }),
  payments: table({
    permission: "canViewRevenue", file: "payments", sort: "date.desc",
    find: (a) => prisma.payment.findMany({ ...a, include: { user: who, invoice: { select: { number: true } }, order: { select: { reference: true, package: { select: { name: true } } } }, subscription: { select: { id: true, endedAt: true, package: { select: { name: true } } } } } }),
    count: (where) => prisma.payment.count({ where }),
    filters: [search("Player, invoice or reference"), { key: "status", label: "Status", type: "select", options: options(PAY) }, { key: "provider", label: "Gateway", type: "select", options: [["payfast", "PayFast"], ["paystack", "Paystack"], ["mock", "Test"]] }, ...DATES],
    where: (p) => ({ ...(p.q ? { OR: [{ user: anyUser(p.q) }, { providerRef: has(p.q) }, { invoice: { number: has(p.q) } }, { order: { reference: has(p.q) } }] } : {}), status: pick(p.status, PAY), provider: pick(p.provider, PROVIDERS), createdAt: range(p) }) satisfies Prisma.PaymentWhereInput,
    columns: [
      { key: "date", label: "Date", sort: (d) => ({ createdAt: d }), csv: (r) => formatDateTime(r.createdAt) },
      { key: "player", label: "Player", sort: (d) => ({ user: { name: d } }), csv: (r) => nameOf(r.user) },
      { key: "package", label: "Package", csv: (r) => r.subscription?.package.name ?? r.order?.package.name },
      { key: "amount", label: "Amount", right: true, sort: (d) => ({ amountCents: d }), csv: (r) => r.amountCents / 100 },
      { key: "refunded", label: "Refunded", right: true, sort: (d) => ({ refundedCents: d }), csv: (r) => r.refundedCents / 100 },
      { key: "status", label: "Status", sort: (d) => ({ status: d }), csv: (r) => r.status },
      { key: "provider", label: "Gateway reference", csv: (r) => `${r.provider} ${r.providerRef}` },
      { key: "invoice", label: "Invoice", csv: (r) => r.invoice?.number },
    ],
  }),
  orders: table({
    permission: "canViewRevenue", file: "orders", sort: "date.desc",
    find: (a) => prisma.order.findMany({ ...a, include: { user: who, package: { select: { name: true } }, promoCode: { select: { code: true } } } }),
    count: (where) => prisma.order.count({ where }),
    filters: [search("Player or reference"), { key: "status", label: "Status", type: "select", options: options(ORDER) }, { key: "tier", label: "Package", type: "select", load: packageOptions }, ...DATES],
    where: (p) => ({ ...(p.q ? { OR: [{ user: anyUser(p.q) }, { reference: has(p.q) }] } : {}), status: pick(p.status, ORDER), package: p.tier ? { slug: p.tier } : undefined, createdAt: range(p) }) satisfies Prisma.OrderWhereInput,
    columns: [
      { key: "date", label: "Date", sort: (d) => ({ createdAt: d }), csv: (r) => formatDateTime(r.createdAt) },
      { key: "reference", label: "Order", csv: (r) => r.reference },
      { key: "player", label: "Player", sort: (d) => ({ user: { name: d } }), csv: (r) => nameOf(r.user) },
      { key: "package", label: "Package", sort: (d) => ({ package: { sortOrder: d } }), csv: (r) => r.package.name },
      { key: "amount", label: "Due today", right: true, sort: (d) => ({ amountCents: d }), csv: (r) => r.amountCents / 100 },
      { key: "promo", label: "Promo code", csv: (r) => r.promoCode?.code },
      { key: "status", label: "Status", sort: (d) => ({ status: d }), csv: (r) => r.status },
    ],
  }),
  cars: table({
    permission: "canApproveCars", file: "car-requests", sort: "date.desc",
    find: (a) => prisma.carRequest.findMany({ ...a, include: { user: who, subscription: { select: { carsUsed: true, carsAllowance: true, package: { select: { name: true } } } }, handledBy: { select: { name: true } }, events: { orderBy: { createdAt: "desc" }, include: { actor: { select: { name: true } } } } } }),
    count: (where) => prisma.carRequest.count({ where }),
    filters: [search("Car or player"), { key: "status", label: "Status", type: "select", options: options(CAR) }, { key: "tier", label: "Package", type: "select", load: packageOptions }, ...DATES],
    where: (p) => ({ ...(p.q ? { OR: [{ carName: has(p.q) }, { user: anyUser(p.q) }] } : {}), status: pick(p.status, CAR), subscription: p.tier ? { package: { slug: p.tier } } : undefined, createdAt: range(p) }) satisfies Prisma.CarRequestWhereInput,
    columns: [
      { key: "car", label: "Car", sort: (d) => ({ carName: d }), csv: (r) => r.carName },
      { key: "player", label: "Player", sort: (d) => ({ user: { name: d } }), csv: (r) => nameOf(r.user) },
      { key: "package", label: "Package", sort: (d) => ({ subscription: { package: { sortOrder: d } } }), csv: (r) => r.subscription.package.name },
      { key: "status", label: "Status", sort: (d) => ({ status: d }), csv: (r) => r.status },
      { key: "priority", label: "Priority", sort: (d) => ({ priority: d }), csv: (r) => (r.priority ? "Yes" : "No") },
      { key: "staff", label: "Handled by", csv: (r) => r.handledBy?.name },
      { key: "date", label: "Asked", sort: (d) => ({ createdAt: d }), csv: (r) => formatDateTime(r.createdAt) },
    ],
  }),
  players: table({
    permission: "canViewPlayers", file: "players", sort: "joined.desc",
    find: (a) => prisma.user.findMany({ ...a, omit: { passwordHash: true }, include: { subscriptions: { where: { status: { in: ["ACTIVE", "PAST_DUE"] } }, select: { package: { select: { name: true } } }, take: 1 } } }),
    count: (where) => prisma.user.count({ where }),
    filters: [search("Name, Discord, email or FiveM ID"), { key: "status", label: "Show", type: "select", options: [["subscribed", "Subscribers"], ["whitelisted", "Whitelisted"], ["banned", "Banned from the store"], ["staff", "Staff accounts"], ["deletion", "Asked for deletion"]] }, ...DATES],
    where: (p) => ({
      ...anyUser(p.q), anonymisedAt: null, createdAt: range(p),
      ...(p.status === "subscribed" ? { subscriptions: { some: { status: { in: ["ACTIVE", "PAST_DUE"] } } } } : p.status === "whitelisted" ? { whitelisted: true } : p.status === "banned" ? { bannedFromStore: true } : p.status === "staff" ? { role: { not: "PLAYER" } } : p.status === "deletion" ? { dataRequests: { some: { type: "DELETION", status: "PENDING" } } } : {}),
    }) satisfies Prisma.UserWhereInput,
    columns: [
      { key: "name", label: "Player", sort: (d) => ({ name: d }), csv: (r) => nameOf(r) },
      { key: "discord", label: "Discord", sort: (d) => ({ discordTag: d }), csv: (r) => r.discordTag },
      { key: "email", label: "Email", sort: (d) => ({ email: d }), csv: (r) => r.email },
      { key: "package", label: "Package", csv: (r) => r.subscriptions[0]?.package.name },
      { key: "linked", label: "FiveM", csv: (r) => (r.licenseId || r.steamHex || r.fivemIdentifier ? "Linked" : "Not linked") },
      { key: "whitelisted", label: "Whitelisted", sort: (d) => ({ whitelisted: d }), csv: (r) => (r.whitelisted ? "Yes" : "No") },
      { key: "joined", label: "Joined", sort: (d) => ({ createdAt: d }), csv: (r) => formatDateTime(r.createdAt) },
    ],
  }),
  applications: table({
    permission: "canReviewApplications", file: "applications", sort: "date.asc",
    find: (a) => prisma.whitelistApplication.findMany({ ...a, include: { user: who, reviewer: { select: { name: true } } } }),
    count: (where) => prisma.whitelistApplication.count({ where }),
    filters: [search("Player name, Discord or email"), { key: "status", label: "Status", type: "select", options: options(APP) }, ...DATES],
    where: (p) => ({ user: anyUser(p.q), status: pick(p.status, APP), createdAt: range(p) }) satisfies Prisma.WhitelistApplicationWhereInput,
    columns: [
      { key: "player", label: "Player", sort: (d) => ({ user: { name: d } }), csv: (r) => nameOf(r.user) },
      { key: "character", label: "Character", csv: (r) => (r.answers as { characterName?: string }).characterName },
      { key: "age", label: "Age", right: true, csv: (r) => (r.answers as { age?: number }).age },
      { key: "hours", label: "RP hours", right: true, csv: (r) => (r.answers as { hours?: number }).hours },
      { key: "score", label: "Score", right: true, sort: (d) => ({ score: d }), csv: (r) => r.score },
      { key: "status", label: "Status", sort: (d) => ({ status: d }), csv: (r) => r.status },
      { key: "reviewer", label: "Reviewed by", csv: (r) => r.reviewer?.name },
      { key: "date", label: "Sent", sort: (d) => ({ createdAt: d }), csv: (r) => formatDateTime(r.createdAt) },
    ],
  }),
  tickets: table({
    permission: "canHandleTickets", file: "tickets", sort: "updated.desc",
    find: (a) => prisma.ticket.findMany({ ...a, include: { user: who, assignee: { select: { name: true } } } }),
    count: (where) => prisma.ticket.count({ where }),
    filters: [search("Subject, number or player"), { key: "status", label: "Status", type: "select", options: options(TICKET) }, { key: "category", label: "Category", type: "select", options: TICKET_CATEGORIES.map((c) => [c, c]) }, ...DATES],
    where: (p) => ({ ...(p.q ? { OR: [{ subject: has(p.q) }, { guestName: has(p.q) }, { guestEmail: has(p.q) }, { user: anyUser(p.q) }, ...(/^#?\d{1,9}$/.test(p.q) ? [{ number: Number(p.q.replace("#", "")) }] : [])] } : {}), status: pick(p.status, TICKET), category: pick(p.category, TICKET_CATEGORIES), createdAt: range(p) }) satisfies Prisma.TicketWhereInput,
    columns: [
      { key: "number", label: "No.", sort: (d) => ({ number: d }), csv: (r) => r.number },
      { key: "subject", label: "Subject", sort: (d) => ({ subject: d }), csv: (r) => r.subject },
      { key: "player", label: "From", csv: (r) => (r.user ? nameOf(r.user) : `${r.guestName} (guest)`) },
      { key: "category", label: "Category", sort: (d) => ({ category: d }), csv: (r) => r.category },
      { key: "status", label: "Status", sort: (d) => ({ status: d }), csv: (r) => r.status },
      { key: "assignee", label: "Assigned to", csv: (r) => r.assignee?.name },
      { key: "updated", label: "Last reply", sort: (d) => ({ lastReplyAt: d }), csv: (r) => formatDateTime(r.lastReplyAt) },
    ],
  }),
  news: table({
    permission: "canPublishNews", file: "news", sort: "updated.desc",
    find: (a) => prisma.newsPost.findMany({ ...a, omit: { contentHtml: true }, include: { category: { select: { name: true } } } }),
    count: (where) => prisma.newsPost.count({ where }),
    filters: [search("Title"), { key: "status", label: "Status", type: "select", options: options(POST) }, { key: "category", label: "Category", type: "select", load: async () => (await prisma.newsCategory.findMany({ orderBy: { sortOrder: "asc" } })).map((c) => [c.slug, c.name]) }, ...DATES],
    where: (p) => ({ title: p.q ? has(p.q) : undefined, status: pick(p.status, POST), category: p.category ? { slug: p.category } : undefined, createdAt: range(p) }) satisfies Prisma.NewsPostWhereInput,
    columns: [
      { key: "title", label: "Title", sort: (d) => ({ title: d }), csv: (r) => r.title },
      { key: "category", label: "Category", sort: (d) => ({ category: { name: d } }), csv: (r) => r.category.name },
      { key: "status", label: "Status", sort: (d) => ({ status: d }), csv: (r) => r.status },
      { key: "author", label: "Author", sort: (d) => ({ authorName: d }), csv: (r) => r.authorName },
      { key: "published", label: "Goes live", sort: (d) => ({ publishedAt: d }), csv: (r) => r.publishedAt && formatDateTime(r.publishedAt) },
      { key: "updated", label: "Last edit", sort: (d) => ({ updatedAt: d }), csv: (r) => formatDateTime(r.updatedAt) },
    ],
  }),
  gallery: table({
    permission: "canManageGallery", file: "gallery", sort: "order.asc",
    find: (a) => prisma.galleryItem.findMany({ ...a, include: { submittedBy: who } }),
    count: (where) => prisma.galleryItem.count({ where }),
    filters: [search("Title or credit"), { key: "status", label: "Status", type: "select", options: options(MOD) }, { key: "category", label: "Category", type: "select", options: GALLERY_CATEGORIES.map((c) => [c, c]) }],
    where: (p) => ({ ...(p.q ? { OR: [{ title: has(p.q) }, { credit: has(p.q) }] } : {}), status: pick(p.status, MOD), category: pick(p.category, GALLERY_CATEGORIES) }) satisfies Prisma.GalleryItemWhereInput,
    columns: [
      { key: "title", label: "Title", sort: (d) => ({ title: d }), csv: (r) => r.title },
      { key: "category", label: "Category", sort: (d) => ({ category: d }), csv: (r) => r.category },
      { key: "status", label: "Status", sort: (d) => ({ status: d }), csv: (r) => r.status },
      { key: "credit", label: "Credit", csv: (r) => r.credit },
      { key: "order", label: "Order", sort: (d) => ({ sortOrder: d }), csv: (r) => r.sortOrder },
      { key: "added", label: "Added", sort: (d) => ({ createdAt: d }), csv: (r) => formatDateTime(r.createdAt) },
    ],
  }),
  promos: table({
    permission: "canManagePromos", file: "promo-codes", sort: "created.desc",
    find: (a) => prisma.promoCode.findMany({ ...a, include: { packages: { select: { id: true, name: true } } } }),
    count: (where) => prisma.promoCode.count({ where }),
    filters: [search("Code"), { key: "active", label: "State", type: "select", options: [["on", "Switched on"], ["off", "Switched off"]] }],
    where: (p) => ({ code: p.q ? has(p.q) : undefined, active: p.active === "on" ? true : p.active === "off" ? false : undefined }) satisfies Prisma.PromoCodeWhereInput,
    columns: [
      { key: "code", label: "Code", sort: (d) => ({ code: d }), csv: (r) => r.code },
      { key: "discount", label: "Discount", csv: (r) => (r.discountType === "PERCENT" ? `${r.discountValue}%` : formatZAR(r.discountValue)) },
      { key: "applies", label: "Applies to", csv: (r) => r.packages.map((p) => p.name).join(", ") || "Every package" },
      { key: "uses", label: "Uses", right: true, sort: (d) => ({ usedCount: d }), csv: (r) => `${r.usedCount}${r.maxUses ? ` of ${r.maxUses}` : ""}` },
      { key: "expires", label: "Ends", sort: (d) => ({ expiresAt: d }), csv: (r) => r.expiresAt && formatDateTime(r.expiresAt) },
      { key: "active", label: "State", sort: (d) => ({ active: d }), csv: (r) => (r.active ? "On" : "Off") },
      { key: "created", label: "Created", sort: (d) => ({ createdAt: d }), csv: (r) => formatDateTime(r.createdAt) },
    ],
  }),
  packages: table({
    permission: "canManageProducts", file: "packages", sort: "order.asc",
    find: (a) => prisma.package.findMany({ ...a, include: { perks: { orderBy: { sortOrder: "asc" } }, _count: { select: { subscriptions: { where: { status: { in: ["ACTIVE", "PAST_DUE"] } } } } } } }),
    count: (where) => prisma.package.count({ where }),
    filters: [search("Name"), { key: "state", label: "Show", type: "select", options: [["visible", "On sale"], ["hidden", "Hidden"], ["archived", "Archived"]] }],
    where: (p) => ({ name: p.q ? has(p.q) : undefined, ...(p.state === "archived" ? { archivedAt: { not: null } } : { archivedAt: null, visible: p.state === "visible" ? true : p.state === "hidden" ? false : undefined }) }) satisfies Prisma.PackageWhereInput,
    columns: [
      { key: "name", label: "Package", sort: (d) => ({ name: d }), csv: (r) => r.name },
      { key: "price", label: "Price", right: true, sort: (d) => ({ priceCents: d }), csv: (r) => r.priceCents / 100 },
      { key: "cars", label: "Cars a month", right: true, sort: (d) => ({ carsPerMonth: d }), csv: (r) => r.carsPerMonth },
      { key: "mlo", label: "Walk-in MLO", sort: (d) => ({ walkInMlo: d }), csv: (r) => (r.walkInMlo ? "Yes" : "No") },
      { key: "subscribers", label: "Subscribers", right: true, csv: (r) => r._count.subscriptions },
      { key: "visible", label: "State", sort: (d) => ({ visible: d }), csv: (r) => (r.archivedAt ? "Archived" : r.visible ? "On sale" : "Hidden") },
      { key: "order", label: "Order", sort: (d) => ({ sortOrder: d }), csv: (r) => r.sortOrder },
    ],
  }),
  audit: table({
    permission: "canViewAudit", file: "audit-log", sort: "date.desc",
    find: (a) => prisma.auditLog.findMany(a),
    count: (where) => prisma.auditLog.count({ where }),
    filters: [search("Person, action or record ID"), { key: "entity", label: "What changed", type: "select", load: async () => (await prisma.auditLog.findMany({ distinct: ["entity"], select: { entity: true }, orderBy: { entity: "asc" } })).map((e) => [e.entity, e.entity.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/ [A-Z]/g, (m) => m.toLowerCase())]) }, ...DATES],
    where: (p) => ({ ...(p.q ? { OR: [{ actorName: has(p.q) }, { action: has(p.q) }, { entityId: p.q }] } : {}), entity: p.entity || undefined, createdAt: range(p) }) satisfies Prisma.AuditLogWhereInput,
    columns: [
      { key: "date", label: "When", sort: (d) => ({ createdAt: d }), csv: (r) => formatDateTime(r.createdAt) },
      { key: "actor", label: "Who", sort: (d) => ({ actorName: d }), csv: (r) => r.actorName },
      { key: "action", label: "Action", sort: (d) => ({ action: d }), csv: (r) => r.action },
      { key: "entity", label: "Record", sort: (d) => ({ entity: d }), csv: (r) => `${r.entity} ${r.entityId ?? ""}` },
      { key: "ip", label: "IP address", csv: (r) => r.ip },
    ],
  }),
};
export type TableKey = keyof typeof TABLES;
export type RowOf<K extends TableKey> = Awaited<ReturnType<(typeof TABLES)[K]["find"]>>[number];
export const userName = nameOf;

export const PAGE_SIZES = [25, 50, 100];
export interface Page<R> { rows: R[]; total: number; page: number; pages: number; size: number; sortKey: string; dir: Dir; params: Params; filters: (Filter & { options: [string, string][] })[] }

function orderOf<R>(t: Table<R>, raw: string | undefined) {
  const parse = (v: string) => { const [key, dir] = v.split("."); const col = t.columns.find((c) => c.key === key && c.sort); return col && (dir === "asc" || dir === "desc") ? { key, dir: dir as Dir, by: col.sort!(dir as Dir) } : null; };
  return (raw && parse(raw)) || parse(t.sort)!;
}

export async function loadPage<K extends TableKey>(key: K, sp: Params, extra?: object): Promise<Page<RowOf<K>>> {
  const t = TABLES[key] as unknown as Table<RowOf<K>>;
  const params = Object.fromEntries(Object.entries(sp).filter(([, v]) => typeof v === "string" && v.trim()).map(([k, v]) => [k, v!.trim().slice(0, 120)]));
  const size = PAGE_SIZES.includes(Number(params.size)) ? Number(params.size) : PAGE_SIZES[0];
  const where = { AND: [t.where(params), extra ?? {}] }, order = orderOf(t, params.sort);
  const [total, filters] = await Promise.all([t.count(where), Promise.all(t.filters.map(async (f) => ({ ...f, load: undefined, options: f.options ?? (f.load ? await f.load() : []) })))]);
  const pages = Math.max(1, Math.ceil(total / size)), page = Math.min(pages, Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1));
  const rows = await t.find({ where, orderBy: [order.by, { id: "asc" }], skip: (page - 1) * size, take: size });
  return { rows, total, page, pages, size, sortKey: order.key, dir: order.dir, params, filters };
}

/** Quotes a value and stops spreadsheets from running text that looks like a formula. */
export function csvCell(v: unknown) {
  if (v === null || v === undefined) return "";
  if (typeof v === "number") return String(v);
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const BATCH = 1000, MAX_ROWS = 100_000;
export function csvStream(key: TableKey, sp: Params): ReadableStream<Uint8Array> {
  const t = TABLES[key] as unknown as Table<Record<string, unknown>>;
  const order = orderOf(t, sp.sort), enc = new TextEncoder();
  let skip = 0;
  return new ReadableStream({
    start(c) { c.enqueue(enc.encode(`\uFEFF${t.columns.map((x) => csvCell(x.label)).join(",")}\r\n`)); },
    async pull(c) {
      const rows = await t.find({ where: t.where(sp), orderBy: [order.by, { id: "asc" }], skip, take: BATCH });
      if (rows.length) c.enqueue(enc.encode(rows.map((r) => t.columns.map((x) => csvCell(x.csv(r))).join(",")).join("\r\n") + "\r\n"));
      skip += rows.length;
      if (rows.length < BATCH || skip >= MAX_ROWS) c.close();
    },
  });
}

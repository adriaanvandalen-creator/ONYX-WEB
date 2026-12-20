import "server-only";
import type { Prisma, StaffTier } from "@prisma/client";
import { unstable_cache } from "next/cache";
import { readingTime } from "../format";
import { asList } from "../lists";
import { prisma } from "../prisma";
import { sanitizeHtml } from "../sanitize";
import { getSystemValue } from "../settings";
import { mediaUrl, resolveHtmlMedia } from "../storage";

/**
 * Read models for public pages. Cached and tagged; dashboard mutations call
 * revalidateTag with the same tag, so edits show on the next request.
 */
const cached = <A extends unknown[], R>(key: string, fn: (...a: A) => Promise<R>, revalidate = 300) => unstable_cache(fn, [key], { tags: [key.split(":")[0]], revalidate });

export const getPackages = cached("packages", async () => {
  const [rows, taken] = await Promise.all([
    prisma.package.findMany({ where: { visible: true, archivedAt: null }, orderBy: [{ sortOrder: "asc" }, { priceCents: "asc" }], include: { perks: { orderBy: { sortOrder: "asc" } } } }),
    prisma.subscription.groupBy({ by: ["packageId"], where: { status: { in: ["ACTIVE", "PAST_DUE"] } }, _count: true }),
  ]);
  return rows.map((p) => ({
    id: p.id, slug: p.slug, name: p.name, subtitle: p.subtitle, description: p.description, entitlementText: p.entitlementText, priceCents: p.priceCents, interval: p.interval,
    carsPerMonth: p.carsPerMonth, walkInMlo: p.walkInMlo, crownStyle: p.crownStyle, accentColor: p.accentColor, badgeText: p.badgeText, image: mediaUrl(p.imageUrl), featured: p.featured,
    soldOut: p.stockLimit !== null && (taken.find((t) => t.packageId === p.id)?._count ?? 0) >= p.stockLimit,
    perks: p.perks.map((k) => ({ label: k.label, icon: k.icon })),
  }));
}, 60);
export type PublicPackage = Awaited<ReturnType<typeof getPackages>>[number];

export const getFeatures = cached("features", async () => (await prisma.feature.findMany({ where: { visible: true }, orderBy: { sortOrder: "asc" } })).map((f) => ({ id: f.id, title: f.title, body: f.body, icon: f.icon, image: mediaUrl(f.imageUrl) ?? "/photos/johannesburg-dawn.webp" })));
export type PublicFeature = Awaited<ReturnType<typeof getFeatures>>[number];

export const getFaqs = cached("faqs", async (section: "packages" | "join") => prisma.faq.findMany({ where: { section, visible: true }, orderBy: { sortOrder: "asc" }, select: { id: true, question: true, answer: true } }));

export const getStaff = cached("staff", async () => {
  const rows = await prisma.staffMember.findMany({ where: { visible: true }, orderBy: { sortOrder: "asc" } });
  return (["OWNER", "ADMIN", "MODERATOR", "SUPPORT"] as StaffTier[]).map((tier) => ({ tier, members: rows.filter((r) => r.tier === tier).map((r) => ({ id: r.id, name: r.name, roleTitle: r.roleTitle, discordTag: r.discordTag, bio: r.bio, avatar: mediaUrl(r.avatarUrl) })) })).filter((t) => t.members.length);
});
export type StaffCardData = Awaited<ReturnType<typeof getStaff>>[number]["members"][number];

export const getRules = cached("rules", async () => {
  const [categories, updatedAt] = await Promise.all([
    prisma.ruleCategory.findMany({ orderBy: { sortOrder: "asc" }, include: { rules: { where: { published: true }, orderBy: { sortOrder: "asc" } } } }),
    getSystemValue<string>("rulesUpdatedAt"),
  ]);
  return { updatedAt, categories: categories.filter((c) => c.rules.length).map((c) => ({ id: c.id, slug: c.slug, title: c.title, intro: c.intro, rules: c.rules.map((r) => ({ id: r.id, title: r.title, body: r.body })) })) };
});
export type RuleData = Awaited<ReturnType<typeof getRules>>;

const live = (): Prisma.NewsPostWhereInput => ({ status: { in: ["PUBLISHED", "SCHEDULED"] }, publishedAt: { lte: new Date() } });
const card = { id: true, slug: true, title: true, excerpt: true, coverUrl: true, publishedAt: true, pinned: true, contentHtml: true, category: { select: { name: true, slug: true } } } as const;
type CardRow = Prisma.NewsPostGetPayload<{ select: typeof card }>;
const toCard = ({ contentHtml, coverUrl, publishedAt, ...p }: CardRow) => ({ ...p, cover: mediaUrl(coverUrl) ?? "/photos/johannesburg-dawn.webp", publishedAt: publishedAt!.toISOString(), minutes: readingTime(contentHtml) });
export type PostCard = ReturnType<typeof toCard>;

export const NEWS_PAGE_SIZE = 9;
export const getPosts = cached("news", async (category: string | null, page: number) => {
  const where = { ...live(), ...(category ? { category: { slug: category } } : {}) };
  const featured = page === 1 ? await prisma.newsPost.findFirst({ where: { ...where, pinned: true }, orderBy: { publishedAt: "desc" }, select: card }) : null;
  const pinnedId = featured?.id ?? (await prisma.newsPost.findFirst({ where: { ...where, pinned: true }, orderBy: { publishedAt: "desc" }, select: { id: true } }))?.id;
  const rest = { ...where, ...(pinnedId ? { id: { not: pinnedId } } : {}) };
  const [rows, total] = await Promise.all([prisma.newsPost.findMany({ where: rest, orderBy: { publishedAt: "desc" }, skip: (page - 1) * NEWS_PAGE_SIZE, take: NEWS_PAGE_SIZE, select: card }), prisma.newsPost.count({ where: rest })]);
  return { featured: featured && toCard(featured), posts: rows.map(toCard), pages: Math.max(1, Math.ceil(total / NEWS_PAGE_SIZE)) };
}, 60);
export const getLatestPosts = cached("news:latest", async (take: number) => (await prisma.newsPost.findMany({ where: live(), orderBy: { publishedAt: "desc" }, take, select: card })).map(toCard), 60);
export const getPostLinks = cached("news:links", async () => (await prisma.newsPost.findMany({ where: live(), orderBy: { publishedAt: "desc" }, take: 5000, select: { slug: true, updatedAt: true } })).map((p) => ({ slug: p.slug, updatedAt: p.updatedAt.toISOString() })));
export const getNewsCategories = cached("news:categories", async () => prisma.newsCategory.findMany({ orderBy: { sortOrder: "asc" }, select: { name: true, slug: true } }));

export const postView = (p: Prisma.NewsPostGetPayload<{ include: { category: true } }>) => ({ title: p.title, slug: p.slug, excerpt: p.excerpt, html: resolveHtmlMedia(sanitizeHtml(p.contentHtml)), cover: mediaUrl(p.coverUrl) ?? "/photos/johannesburg-dawn.webp", author: p.authorName, tags: asList(p.tags), category: { name: p.category.name, slug: p.category.slug }, publishedAt: (p.publishedAt ?? new Date()).toISOString(), updatedAt: p.updatedAt.toISOString(), minutes: readingTime(p.contentHtml), seoTitle: p.seoTitle, seoDescription: p.seoDescription });
export type PostView = ReturnType<typeof postView>;

export const getPost = cached("news:post", async (slug: string) => {
  const p = await prisma.newsPost.findFirst({ where: { slug, ...live() }, include: { category: true } });
  if (!p) return null;
  const near = { select: { slug: true, title: true } } as const;
  const [prev, next] = await Promise.all([
    prisma.newsPost.findFirst({ where: { AND: [live(), { publishedAt: { lt: p.publishedAt! } }] }, orderBy: { publishedAt: "desc" }, ...near }),
    prisma.newsPost.findFirst({ where: { AND: [live(), { publishedAt: { gt: p.publishedAt! } }] }, orderBy: { publishedAt: "asc" }, ...near }),
  ]);
  return { ...postView(p), prev, next };
}, 60);

export const getGallery = cached("gallery", async () => (await prisma.galleryItem.findMany({ where: { status: "APPROVED" }, orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }], take: 200 })).map((g) => ({ id: g.id, title: g.title, category: g.category, credit: g.credit, width: g.width, height: g.height, src: mediaUrl(g.imageUrl) })));
export type GalleryShot = Awaited<ReturnType<typeof getGallery>>[number];


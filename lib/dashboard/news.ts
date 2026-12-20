import "server-only";
import type { User } from "@prisma/client";
import { revalidateTag } from "next/cache";
import type { z } from "zod";
import { audit } from "../audit";
import { AppError } from "../errors";
import { fromSastInput } from "../format";
import { prisma } from "../prisma";
import { sanitizeHtml } from "../sanitize";
import type { newsSchema } from "../validation/dashboard";

/** The editor shows signed links that run out. The database keeps the lasting reference instead. */
const unsign = (html: string) => html.replace(/src="(?:https?:\/\/[^"/]+)?\/api\/media\/([\w-]+\/[\w-]+\.webp)(?:\?[^"]*)?"/g, 'src="media:$1"');

export async function saveNews(id: string | null, input: z.infer<typeof newsSchema>, user: User, ip?: string) {
  const when = input.publishedAt ? fromSastInput(input.publishedAt) : null;
  const { publishedAt: _, ...rest } = input;
  const row = await prisma.$transaction(async (tx) => {
    const before = id ? await tx.newsPost.findUnique({ where: { id } }) : null;
    if (id && !before) throw new AppError("NOT_FOUND", "That post no longer exists.");
    const now = new Date();
    if (input.status === "SCHEDULED" && when! <= now) throw new AppError("VALIDATION", "Pick a time in the future, or publish it now.", { publishedAt: "Pick a time in the future" });
    const publishedAt = input.status === "DRAFT" ? (when ?? before?.publishedAt ?? null) : input.status === "PUBLISHED" ? (when && when <= now ? when : before?.status === "PUBLISHED" && before.publishedAt ? before.publishedAt : now) : when;
    const data = { ...rest, contentHtml: sanitizeHtml(unsign(input.contentHtml)), coverUrl: input.coverUrl || null, seoTitle: input.seoTitle || null, seoDescription: input.seoDescription || null, publishedAt };
    // One post leads the news page at a time.
    if (input.pinned) await tx.newsPost.updateMany({ where: { pinned: true, ...(id ? { id: { not: id } } : {}) }, data: { pinned: false } });
    const saved = id ? await tx.newsPost.update({ where: { id }, data }) : await tx.newsPost.create({ data: { ...data, authorId: user.id } });
    await audit({ actor: user, action: id ? (before!.status !== saved.status ? `news.${saved.status.toLowerCase()}` : "news.updated") : "news.created", entity: "NewsPost", entityId: saved.id, before, after: saved, ip }, tx);
    return saved;
  });
  revalidateTag("news");
  return { id: row.id, slug: row.slug };
}

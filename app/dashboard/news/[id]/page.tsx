import { notFound } from "next/navigation";
import { NewsEditor } from "@/components/dashboard/news-editor";
import { PageHead } from "@/components/dashboard/ui";
import { toSastInput } from "@/lib/format";
import { asList } from "@/lib/lists";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/session";
import { mediaUrl, resolveHtmlMedia } from "@/lib/storage";

export const metadata = { title: "Edit post" };

/** Edits one post. The address /dashboard/news/new starts an empty one. */
export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await requireStaff("canPublishNews");
  const { id } = await params, fresh = id === "new";
  const [post, categories] = await Promise.all([fresh ? null : prisma.newsPost.findUnique({ where: { id } }), prisma.newsCategory.findMany({ orderBy: { sortOrder: "asc" } })]);
  if (!fresh && !post) notFound();
  const live = post && post.status !== "DRAFT" && post.publishedAt && post.publishedAt <= new Date() ? `/news/${post.slug}` : null;
  const values = post
    ? { title: post.title, excerpt: post.excerpt, contentHtml: resolveHtmlMedia(post.contentHtml), status: post.status, publishedAt: post.publishedAt ? toSastInput(post.publishedAt) : "", pinned: post.pinned, cover: post.coverUrl ? { ref: post.coverUrl, url: mediaUrl(post.coverUrl) } : null, categoryId: post.categoryId, authorName: post.authorName, tags: asList(post.tags).join(", "), slug: post.slug, seoTitle: post.seoTitle ?? "", seoDescription: post.seoDescription ?? "" }
    : { title: "", excerpt: "", contentHtml: "", status: "DRAFT", publishedAt: "", pinned: false, cover: null, categoryId: categories[0]?.id ?? "", authorName: user.name ?? "ONYX RP", tags: "", slug: "", seoTitle: "", seoDescription: "" };
  return (
    <>
      <PageHead back={["/dashboard/news", "All posts"]} title={post ? post.title : "Write a post"} />
      <NewsEditor key={id} id={post?.id} values={values} categories={categories.map((c) => [c.id, c.name])} live={live} />
    </>
  );
}

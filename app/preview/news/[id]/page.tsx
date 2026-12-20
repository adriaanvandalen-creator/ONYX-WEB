import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Article } from "@/components/site/article";
import { StatusBadge } from "@/components/ui/badge";
import { postView } from "@/lib/data/public";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };

export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff("canPublishNews");
  const post = await prisma.newsPost.findUnique({ where: { id: (await params).id }, include: { category: true } });
  if (!post) notFound();
  return (
    <>
      <div className="fixed inset-x-0 top-0 z-header flex flex-wrap items-center justify-between gap-3 border-b bg-black px-5 py-3"><p className="flex items-center gap-3">Preview of the last saved version <StatusBadge status={post.status} /></p><Link href={`/dashboard/news/${post.id}`} className="text-link">Back to editing</Link></div>
      <article><Article post={postView(post)} /></article>
    </>
  );
}

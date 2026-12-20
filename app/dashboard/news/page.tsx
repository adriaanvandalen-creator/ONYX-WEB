import { Pin } from "lucide-react";
import Link from "next/link";
import { ContentList } from "@/components/dashboard/content-list";
import { DataTable } from "@/components/dashboard/data-table";
import { PageHead, Panel } from "@/components/dashboard/ui";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Params } from "@/lib/dashboard/tables";
import { formatDateTime, timeAgo } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/session";

export const metadata = { title: "News" };

export default async function NewsPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireStaff("canPublishNews");
  const categories = await prisma.newsCategory.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { posts: true } } } });
  return (
    <>
      <PageHead title="News" action={<Button asChild><Link href="/dashboard/news/new">Write a post</Link></Button>} />
      <DataTable
        table="news" base="/dashboard/news" sp={await searchParams} empty="Write the first post for your players."
        cells={{ title: (p) => <span className="flex items-center gap-2"><Link href={`/dashboard/news/${p.id}`} className="text-link">{p.title}</Link>{p.pinned && <Pin className="h-4 w-4 shrink-0 text-gold" aria-label="Pinned" />}</span>, status: (p) => <StatusBadge status={p.status} />, published: (p) => (p.publishedAt ? formatDateTime(p.publishedAt) : ""), updated: (p) => timeAgo(p.updatedAt) }}
      />
      <Panel title="Categories" className="mt-8"><ContentList url="/api/dashboard/content/news-categories" noun="Category" addLabel="Add a category" fields={[{ name: "name", label: "Name", required: true }]} defaults={{ name: "" }} items={categories.map((c) => ({ id: c.id, title: c.name, note: `${c._count.posts} ${c._count.posts === 1 ? "post" : "posts"}`, values: { name: c.name } }))} /></Panel>
    </>
  );
}

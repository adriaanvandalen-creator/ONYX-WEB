import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SectionHeading } from "@/components/brand/heading";
import { PostCard } from "@/components/site/post-card";
import { EmptyState } from "@/components/ui/misc";
import { getNewsCategories, getPosts } from "@/lib/data/public";
import { pageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";

type Props = { searchParams: Promise<{ category?: string; page?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { category, page } = await searchParams;
  const qs = new URLSearchParams({ ...(category ? { category } : {}), ...(Number(page) > 1 ? { page: page! } : {}) }).toString();
  const meta = await pageMeta({ title: "News", description: "Updates, events and announcements from ONYX RP.", path: "/news" });
  return qs ? { ...meta, alternates: { canonical: `/news?${qs}` } } : meta;
}

export default async function NewsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const page = Math.max(1, Math.min(500, Number.parseInt(sp.page ?? "1", 10) || 1));
  const categories = await getNewsCategories();
  const category = categories.find((c) => c.slug === sp.category);
  if (sp.category && !category) notFound();
  const { featured, posts, pages } = await getPosts(category?.slug ?? null, page);
  const href = (c?: string, p = 1) => { const q = new URLSearchParams({ ...(c ? { category: c } : {}), ...(p > 1 ? { page: String(p) } : {}) }).toString(); return `/news${q ? `?${q}` : ""}`; };
  return (
    <div className="container pb-28 pt-[calc(var(--header-h)+3rem)]">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        <SectionHeading as="h1" auto size="xl" title={category?.name ?? "News"} />
        <nav aria-label="News categories" className="flex flex-wrap gap-2">
          {[{ name: "Everything", slug: "" }, ...categories].map((c) => (
            <Link key={c.slug} href={href(c.slug)} data-no-transition aria-current={(category?.slug ?? "") === c.slug ? "page" : undefined} className="press border border-chrome-1/25 px-4 py-2 font-medium text-text hover:border-chrome-1 aria-[current]:border-chrome-1 aria-[current]:bg-chrome-1 aria-[current]:text-void">{c.name}</Link>
          ))}
        </nav>
      </div>
      {featured && <div className="mt-12"><PostCard post={featured} wide /></div>}
      {posts.length > 0 ? (
        <div className={cn("mt-14 grid gap-x-8 gap-y-14 md:grid-cols-2", posts.length > 4 && "lg:grid-cols-3")}>{posts.map((p) => <PostCard key={p.id} post={p} />)}</div>
      ) : !featured && <EmptyState className="mt-12" title="Nothing here yet" action={category && <Link href="/news" className="text-link">See all news</Link>}>New posts land here first, then on Discord.</EmptyState>}
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-16 flex items-center justify-between border-t pt-6">
          {page > 1 ? <Link href={href(category?.slug, page - 1)} data-no-transition className="text-link">Newer posts</Link> : <span />}
          <p className="tabular text-muted">Page {page} of {pages}</p>
          {page < pages ? <Link href={href(category?.slug, page + 1)} data-no-transition className="text-link">Older posts</Link> : <span />}
        </nav>
      )}
    </div>
  );
}

import Image from "next/image";
import Link from "next/link";
import { Drift } from "@/components/motion/scroll-fx";
import type { PostCard as Post } from "@/lib/data/public";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export function PostCard({ post, wide, lead }: { post: Post; wide?: boolean; lead?: boolean }) {
  return (
    <article className={cn("group relative", wide && "grid gap-x-10 gap-y-5 lg:grid-cols-[1.5fr_1fr] lg:items-center")} data-cursor="Read">
      <div className={cn("relative overflow-hidden bg-panel", lead ? "aspect-[4/3]" : "aspect-[3/2]")}>
        <Drift><Image src={post.cover} alt="" fill sizes={wide || lead ? "(max-width: 1024px) 100vw, 780px" : "(max-width: 768px) 100vw, 400px"} priority={wide} className="photo object-cover" /></Drift>
      </div>
      <div className={cn(!wide && "pt-5")}>
        <p className="text-[0.95rem] text-muted">{post.category.name}, <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time></p>
        <h3 className={cn("mt-2 text-[1.45rem] font-semibold leading-snug text-text", (wide || lead) && "lg:text-[2.2rem] lg:leading-tight")}>
          <Link href={`/news/${post.slug}`} className="decoration-chrome-1/60 decoration-2 underline-offset-4 after:absolute after:inset-0 group-hover:underline">{post.title}</Link>
        </h3>
        <p className="mt-2 leading-relaxed text-text/75">{post.excerpt}</p>
      </div>
    </article>
  );
}

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ParallaxLayer } from "@/components/motion/parallax-layer";
import type { PostView } from "@/lib/data/public";
import { formatDate } from "@/lib/format";
import { PAGE_HEADER } from "@/lib/photo-sizes";

/** One news post. The dashboard preview uses the same component, so what staff check is what players get. */
export function Article({ post, aside }: { post: PostView; aside?: ReactNode }) {
  return (
    <>
      <header className="relative flex min-h-[min(84svh,820px)] items-end overflow-hidden">
        <ParallaxLayer speed={0.14} className="absolute inset-x-0 -inset-y-[9%]"><Image src={post.cover} alt="" fill priority sizes={PAGE_HEADER} className="object-cover" /></ParallaxLayer>
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(rgb(var(--onyx-void-rgb)/0.5),transparent_26%,transparent_40%,rgb(var(--onyx-void-rgb)/0.78)_78%,var(--onyx-void))]" />
        <div className="container relative pb-10 pt-40">
          <h1 className="rise max-w-[20ch] text-[clamp(2.4rem,5.6vw,4.6rem)] font-bold leading-[1.04] text-chrome-1">{post.title}</h1>
          <p className="rise mt-5 flex flex-wrap gap-x-5 gap-y-1 text-text/90 [--delay:90ms]">
            <Link href={`/news?category=${post.category.slug}`} className="text-link">{post.category.name}</Link>
            <span>By {post.author}</span>
            <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
            <span>{post.minutes} min read</span>
          </p>
        </div>
      </header>
      <div className="container grid gap-x-16 gap-y-12 pb-20 pt-8 lg:grid-cols-[minmax(0,70ch)_1fr]">
        <div>
          {post.excerpt && <p className="mb-8 text-[1.35rem] leading-relaxed text-text">{post.excerpt}</p>}
          {/* Sanitised on the server in postView. */}
          <div className="prose prose-onyx max-w-none text-[1.12rem] leading-[1.75] prose-img:w-full" dangerouslySetInnerHTML={{ __html: post.html }} />
        </div>
        <aside className="lg:sticky lg:top-32 lg:self-start">
          {aside}
          {post.tags.length > 0 && <p className="mt-6 text-muted">Tagged {post.tags.join(", ")}</p>}
        </aside>
      </div>
    </>
  );
}

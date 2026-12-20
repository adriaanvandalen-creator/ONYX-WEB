import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Article } from "@/components/site/article";
import { JsonLd } from "@/components/site/json-ld";
import { Share } from "@/components/site/share";
import { getPost } from "@/lib/data/public";
import { env } from "@/lib/env";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return { title: "Post not found" };
  const title = post.seoTitle || post.title, description = post.seoDescription || post.excerpt;
  return { title, description, alternates: { canonical: `/news/${slug}` }, openGraph: { type: "article", title, description, publishedTime: post.publishedAt, modifiedTime: post.updatedAt, authors: [post.author], url: `/news/${slug}`, images: [{ url: `/og/news/${slug}`, width: 1200, height: 630, alt: title }] }, twitter: { card: "summary_large_image", title, description, images: [`/og/news/${slug}`] } };
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();
  const url = `${env.APP_URL}/news/${slug}`;
  return (
    <article>
      <Article post={post} aside={<Share title={post.title} url={url} />} />
      {(post.prev || post.next) && (
        <nav aria-label="More posts" className="border-t">
          <div className="container grid sm:grid-cols-2">
            {post.prev ? <Link href={`/news/${post.prev.slug}`} className="group py-10 sm:pr-8"><span className="text-muted">Previous post</span><span className="mt-1 block text-[1.4rem] font-semibold text-text decoration-2 underline-offset-4 group-hover:underline">{post.prev.title}</span></Link> : <span />}
            {post.next && <Link href={`/news/${post.next.slug}`} className="group border-t py-10 sm:border-l sm:border-t-0 sm:pl-8 sm:text-right"><span className="text-muted">Next post</span><span className="mt-1 block text-[1.4rem] font-semibold text-text decoration-2 underline-offset-4 group-hover:underline">{post.next.title}</span></Link>}
          </div>
        </nav>
      )}
      <JsonLd data={{ "@type": "Article", headline: post.title, description: post.excerpt, image: new URL(post.cover, env.APP_URL).toString(), datePublished: post.publishedAt, dateModified: post.updatedAt, author: { "@type": "Person", name: post.author }, publisher: { "@id": `${env.APP_URL}/#org` }, mainEntityOfPage: url }} />
    </article>
  );
}

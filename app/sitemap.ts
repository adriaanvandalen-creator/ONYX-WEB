import type { MetadataRoute } from "next";
import { getPostLinks, getRules } from "@/lib/data/public";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";
const PAGES: [string, number][] = [["", 1], ["/packages", 0.9], ["/join", 0.9], ["/features", 0.8], ["/rules", 0.8], ["/news", 0.7], ["/gallery", 0.6], ["/staff", 0.5], ["/apply", 0.7], ["/support", 0.4], ["/terms", 0.2], ["/privacy", 0.2], ["/refunds", 0.2], ["/cookies", 0.1], ["/credits", 0.1]];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, rules] = await Promise.all([getPostLinks(), getRules()]);
  return [
    ...PAGES.map(([p, priority]) => ({ url: `${env.APP_URL}${p}`, priority, ...(p === "/rules" && rules.updatedAt ? { lastModified: rules.updatedAt } : p === "/news" && posts[0] ? { lastModified: posts[0].updatedAt } : {}) })),
    ...posts.map((p) => ({ url: `${env.APP_URL}/news/${p.slug}`, lastModified: p.updatedAt, priority: 0.6 })),
  ];
}

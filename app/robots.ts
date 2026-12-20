import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: ["/", "/api/media/"], disallow: ["/api/", "/dashboard", "/account", "/checkout", "/preview", "/signin", "/styleguide", "/support/"] }, sitemap: `${env.APP_URL}/sitemap.xml` };
}

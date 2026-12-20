import "server-only";
import type { Metadata } from "next";
import { getSettings } from "./settings";

/** Title and photo on the picture people see when a page is shared. Keys match the page's address. */
export const SHARE_CARDS: Record<string, { title: string; photo: string }> = {
  packages: { title: "Royalty Packages", photo: "car-row" },
  features: { title: "Life in the city", photo: "johannesburg-street" },
  rules: { title: "City rules", photo: "police-night" },
  staff: { title: "Meet the team", photo: "car-meet" },
  news: { title: "City news", photo: "johannesburg-dawn" },
  gallery: { title: "The gallery", photo: "skyline-r34" },
  join: { title: "Join the city", photo: "truck-highway" },
  apply: { title: "Whitelist application", photo: "streetlights-fog" },
  support: { title: "Support", photo: "garage" },
};

/** Complete metadata for a public page: title, description, canonical address and share image. */
export async function pageMeta({ title, description, path }: { title: string; description: string; path: string }): Promise<Metadata> {
  const { general } = await getSettings();
  const key = path.slice(1), full = `${title} | ${general.serverName}`;
  const image = { url: `/og/${key in SHARE_CARDS ? key : "home"}`, width: 1200, height: 630, alt: full };
  return {
    title, description, alternates: { canonical: path },
    openGraph: { type: "website", siteName: general.serverName, locale: "en_ZA", url: path, title: full, description, images: [image] },
    twitter: { card: "summary_large_image", title: full, description, images: [image.url] },
  };
}

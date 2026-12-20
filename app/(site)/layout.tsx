import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Cursor } from "@/components/motion/cursor";
import { MotionPrompt } from "@/components/motion/motion-prompt";
import { CookieConsent } from "@/components/site/cookie-consent";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { Maintenance } from "@/components/site/maintenance";
import { JsonLd, organizationLd } from "@/components/site/json-ld";
import { isStaff } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";

// Pages read cached data but always render per request: content can change at
// any time from the dashboard, and the build must not need a database.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { seo, general } = await getSettings();
  return {
    title: { default: seo.title, template: `%s | ${general.serverName}` },
    description: seo.description,
    openGraph: { type: "website", siteName: general.serverName, locale: "en_ZA", url: "/", title: seo.title, description: seo.description, images: [{ url: "/og/home", width: 1200, height: 630, alt: general.serverName }] },
    twitter: { card: "summary_large_image", title: seo.title, description: seo.description, images: ["/og/home"] },
  };
}

const BANNER = { violet: "bg-purple text-chrome-1", magenta: "bg-[color-mix(in_srgb,var(--onyx-magenta)_62%,var(--onyx-void))] text-chrome-1", gold: "bg-gold text-void", danger: "bg-[color-mix(in_srgb,var(--onyx-danger)_72%,var(--onyx-void))] text-chrome-1" };

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const [settings, user] = await Promise.all([getSettings(), getCurrentUser()]);
  const staff = Boolean(user && isStaff(user.role));
  if (settings.maintenance.enabled && !staff) return <Maintenance message={settings.maintenance.message} name={settings.general.serverName} inviteUrl={settings.discord.inviteUrl} />;
  const { banner } = settings;
  const analytics = process.env.ANALYTICS_SRC ? { src: process.env.ANALYTICS_SRC, domain: process.env.ANALYTICS_DOMAIN ?? "" } : null;
  return (
    <>
      <a href="#main" className="sr-only z-cursor bg-purple px-4 py-2 text-chrome-1 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      {banner.enabled && banner.text && (
        <div className={cn("absolute inset-x-0 top-0 z-header flex h-10 items-center justify-center gap-2 px-4 text-sm font-medium", BANNER[banner.tone])}>
          {banner.link ? <Link href={banner.link} className="flex min-w-0 items-center gap-2"><span className="truncate">{banner.text}</span><ArrowRight className="h-4 w-4 shrink-0" aria-hidden /></Link> : <span className="truncate">{banner.text}</span>}
        </div>
      )}
      <Header user={user && { name: user.name ?? user.discordTag ?? user.email ?? "Player", image: user.image, staff }} inviteUrl={settings.discord.inviteUrl} offset={banner.enabled && Boolean(banner.text)} />
      {settings.maintenance.enabled && <p className="fixed bottom-4 right-4 z-header bg-gold px-4 py-2 text-sm font-semibold text-void">Maintenance mode is on. Only staff can see the site.</p>}
      <main id="main" tabIndex={-1} className="outline-none">{children}</main>
      <Footer settings={settings} cookieChoice={Boolean(analytics)} />
      {analytics && <CookieConsent analytics={analytics} />}
      <MotionPrompt />
      <Cursor />
      <JsonLd data={organizationLd(settings)} />
    </>
  );
}

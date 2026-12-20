import Link from "next/link";
import { FlagZA } from "@/components/brand/logo";
import { MotionToggle } from "@/components/motion/motion-toggle";
import type { Settings } from "@/lib/settings-schema";
import { MIN_AGE } from "@/lib/age";
import { AgeMark } from "./age";
import { CookieSettingsLink } from "./cookie-consent";
import { FooterWordmark } from "./footer-wordmark";
import { BrandIcon, type BrandName } from "./icons";

const COLS = [
  ["The city", [["How to join", "/join"], ["Apply for whitelist", "/apply"], ["Features", "/features"], ["Rules", "/rules"]]],
  ["Community", [["News", "/news"], ["Gallery", "/gallery"], ["Staff", "/staff"], ["Support", "/support"]]],
  ["Store", [["Royalty Packages", "/packages"], ["My account", "/account"], ["Refunds", "/refunds"], ["Terms", "/terms"]]],
] as const;

export function Footer({ settings, cookieChoice }: { settings: Settings; cookieChoice: boolean }) {
  const socials = ([["discord", settings.discord.inviteUrl], ...Object.entries(settings.socials)] as [BrandName, string][]).filter(([, url]) => url);
  return (
    <footer className="relative z-10 border-t bg-void pt-16">
      <div className="container grid gap-10 pb-16 md:grid-cols-[1.6fr_repeat(3,1fr)]">
        <div>
          <p className="text-2xl font-semibold text-text">{settings.general.scriptLine}</p>
          <p className="mt-5 flex items-center gap-3 text-text"><FlagZA className="h-4" />Proudly South African</p>
          <p className="mt-1 text-muted">Playing on SAST (UTC+2)</p>
          <p className="mt-5 flex items-center gap-3 text-text"><AgeMark className="h-6 text-[0.9rem]" />Only for players {MIN_AGE} and older</p>
          {socials.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-2">
              {socials.map(([name, url]) => (
                <li key={name}><a href={url} target="_blank" rel="noreferrer" aria-label={name[0].toUpperCase() + name.slice(1)} className="grid h-11 w-11 place-items-center border border-chrome-1/20 text-text transition-colors duration-micro hover:bg-chrome-1 hover:text-void"><BrandIcon name={name} /></a></li>
              ))}
            </ul>
          )}
        </div>
        {COLS.map(([title, links]) => (
          <nav key={title} aria-label={title}>
            <p className="font-semibold text-text">{title}</p>
            <ul className="mt-4 grid gap-2.5">{links.map(([label, href]) => <li key={href}><Link href={href} className="text-muted transition-colors duration-micro hover:text-text">{label}</Link></li>)}</ul>
          </nav>
        ))}
      </div>
      <FooterWordmark title={settings.general.serverName} />
      <div className="border-t">
        <div className="container flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-6 text-[0.9rem] text-muted">
          <p>© {new Date().getFullYear()} {settings.general.serverName}. Not affiliated with Rockstar Games, Take-Two or Cfx.re.</p>
          <div className="flex flex-wrap gap-x-5 gap-y-2"><Link href="/privacy" className="hover:text-text">Privacy</Link><Link href="/cookies" className="hover:text-text">Cookies</Link><Link href="/credits" className="hover:text-text">Photo credits</Link>{cookieChoice && <CookieSettingsLink />}<MotionToggle className="hover:text-text" /></div>
        </div>
      </div>
    </footer>
  );
}

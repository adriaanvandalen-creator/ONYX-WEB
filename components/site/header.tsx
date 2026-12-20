"use client";

import * as D from "@radix-ui/react-dialog";
import { AnimatePresence, m } from "framer-motion";
import { LayoutDashboard, LogOut, Menu as MenuIcon, User2, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { FlagZA, Logo } from "@/components/brand/logo";
import { MagneticButton } from "@/components/motion/magnetic-button";
import { useMotion } from "@/components/motion/motion-provider";
import { Button } from "@/components/ui/button";
import { Menu, MenuItem, MenuSeparator } from "@/components/ui/menu";
import { cn } from "@/lib/utils";
import { AgeMark } from "./age";
import { BrandIcon } from "./icons";
import { StatusPill } from "./status-pill";
import { signOutAction } from "./sign-out";

export interface HeaderUser { name: string; image: string | null; staff: boolean }

const NAV = [["Packages", "/packages"], ["Features", "/features"], ["Rules", "/rules"], ["Staff", "/staff"], ["News", "/news"], ["Gallery", "/gallery"]] as const;
const MOBILE = [["Home", "/"], ...NAV, ["How to join", "/join"], ["Apply", "/apply"], ["Support", "/support"]] as const;

export function Header({ user, inviteUrl, offset }: { user: HeaderUser | null; inviteUrl: string; offset: boolean }) {
  const pathname = usePathname();
  const { lock } = useMotion();
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 80);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => { if (!open) return; lock(true); return () => lock(false); }, [open, lock]);

  return (
    <header className={cn("fixed inset-x-0 z-header transition-[top] duration-standard", offset && !solid ? "top-10" : "top-0")}>
      <div aria-hidden className={cn("glass absolute inset-0 border-b transition-opacity duration-standard", solid ? "opacity-100" : "opacity-0")} />
      <div className="container relative flex h-[var(--header-h)] items-center justify-between gap-6">
        <Link href="/" className={cn("flex origin-left items-center gap-3 transition-transform duration-standard ease-onyx", solid && "scale-[0.8]")} aria-label="ONYX RP home">
          <Logo priority className="h-16" />
          <FlagZA />
          <AgeMark className="h-6 text-[0.9rem]" />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-7 xl:flex">
          {NAV.map(([label, href]) => (
            <Link key={href} href={href} aria-current={pathname.startsWith(href) ? "page" : undefined} className="nav-link text-[1.02rem] font-semibold text-chrome-1">{label}</Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <StatusPill className="mr-1 hidden md:inline-flex" />
          {inviteUrl && <a href={inviteUrl} target="_blank" rel="noreferrer" aria-label="Join our Discord" className="hidden h-10 w-10 place-items-center text-chrome-1 sm:grid"><BrandIcon name="discord" /></a>}
          {user ? (
            <Menu trigger={<button type="button" aria-label="Account menu" className="grid h-10 w-10 place-items-center overflow-hidden border border-chrome-1/30 bg-panel text-text">{user.image ? <Image src={user.image} alt="" width={40} height={40} /> : <User2 className="h-5 w-5" />}</button>}>
              <p className="truncate px-3 py-2 text-xs text-muted">Signed in as <span className="text-text">{user.name}</span></p>
              <MenuSeparator />
              <MenuItem asChild><Link href="/account"><User2 className="h-4 w-4" />My account</Link></MenuItem>
              {user.staff && <MenuItem asChild><Link href="/dashboard"><LayoutDashboard className="h-4 w-4" />Dashboard</Link></MenuItem>}
              <MenuSeparator />
              <MenuItem onSelect={() => void signOutAction()}><LogOut className="h-4 w-4" />Sign out</MenuItem>
            </Menu>
          ) : (
            <Link href="/signin" className="hidden px-2 text-[1.02rem] font-semibold text-chrome-1 sm:block">Sign in</Link>
          )}
          <MagneticButton className="hidden lg:inline-flex"><Button asChild><Link href="/join">Join the city</Link></Button></MagneticButton>
          <D.Root open={open} onOpenChange={setOpen}>
            <D.Trigger asChild><button type="button" aria-label="Open menu" className="grid h-11 w-11 place-items-center text-text xl:hidden"><MenuIcon className="h-6 w-6" /></button></D.Trigger>
            <AnimatePresence>
              {open && (
                <D.Portal forceMount>
                  <D.Content forceMount asChild aria-describedby={undefined}>
                    <m.div data-lenis-prevent initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="fixed inset-0 z-overlay overflow-y-auto bg-void">
                      <div className="container relative flex min-h-full flex-col">
                        <div className="flex h-[var(--header-h)] items-center justify-between">
                          <D.Title className="sr-only">Menu</D.Title>
                          <Logo />
                          <D.Close asChild><button type="button" aria-label="Close menu" className="grid h-11 w-11 place-items-center"><X className="h-6 w-6" /></button></D.Close>
                        </div>
                        <nav aria-label="Mobile" className="grid flex-1 content-center py-6">
                          {MOBILE.map(([label, href], i) => (
                            <m.div key={href} initial={{ opacity: 0, x: -28 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.06 + i * 0.045 }}>
                              <Link href={href} className={cn("display block py-1.5 text-[clamp(1.9rem,9vw,3rem)] text-chrome-1", pathname === href && "underline decoration-violet decoration-4 underline-offset-8")}>{label}</Link>
                            </m.div>
                          ))}
                        </nav>
                        <div className="grid gap-4 border-t border-line py-6">
                          <StatusPill />
                          <div className="flex flex-wrap gap-3">
                            <Button asChild><Link href="/join">Join the city</Link></Button>
                            {!user && <Button asChild variant="outline"><Link href="/signin">Sign in</Link></Button>}
                          </div>
                        </div>
                      </div>
                    </m.div>
                  </D.Content>
                </D.Portal>
              )}
            </AnimatePresence>
          </D.Root>
        </div>
      </div>
    </header>
  );
}

"use client";

import * as D from "@radix-ui/react-dialog";
import { BadgePercent, Car, CreditCard, FileText, Gauge, Images, KeyRound, LifeBuoy, LogOut, Menu as MenuIcon, Newspaper, Package, Repeat, Scale, ScrollText, Settings, Sparkles, UserCog, Users, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { signOutAction } from "@/components/site/sign-out";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = { overview: Gauge, packages: Package, subscriptions: Repeat, payments: CreditCard, promos: BadgePercent, cars: Car, players: Users, applications: FileText, tickets: LifeBuoy, news: Newspaper, rules: Scale, gallery: Images, staff: UserCog, team: KeyRound, content: Sparkles, settings: Settings, audit: ScrollText };

export interface NavGroup { title: string; items: { key: string; label: string; href: string; count?: number }[] }
interface Props { groups: NavGroup[]; name: string; role: string }

function Items({ groups }: { groups: NavGroup[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Dashboard" className="grid gap-6">
      {groups.map((g) => (
        <div key={g.title}>
          {g.title && <p className="px-3 pb-1.5 text-sm text-muted">{g.title}</p>}
          <ul className="grid gap-px">
            {g.items.map((i) => {
              const Icon = ICONS[i.key], on = i.href === "/dashboard" ? path === i.href : path.startsWith(i.href);
              return (
                <li key={i.key}>
                  <Link href={i.href} aria-current={on ? "page" : undefined} className={cn("flex items-center gap-3 px-3 py-2 font-medium text-text/80 transition-colors duration-micro hover:bg-chrome-1/[0.06] hover:text-text", on && "bg-chrome-1/10 text-chrome-1 shadow-[inset_2px_0_0_var(--onyx-violet)]")}>
                    <Icon className="h-[1.15rem] w-[1.15rem] shrink-0" aria-hidden />
                    <span className="flex-1">{i.label}</span>
                    {Boolean(i.count) && <span className="tabular min-w-6 bg-chrome-1 px-1.5 text-center text-sm font-bold text-void">{i.count}<span className="sr-only"> waiting</span></span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function Account({ name, role }: Omit<Props, "groups">) {
  return (
    <div className="border-t pt-4">
      <p className="truncate px-3 font-semibold">{name}</p>
      <p className="px-3 text-sm text-muted">{role}</p>
      <div className="mt-2 flex items-center justify-between"><Link href="/" className="px-3 py-2 text-sm font-medium text-text/80 hover:text-text">View website</Link><form action={signOutAction}><button type="submit" className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-text/80 hover:text-text"><LogOut className="h-4 w-4" aria-hidden />Sign out</button></form></div>
    </div>
  );
}

export function DashboardNav(props: Props) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  return (
    <>
      <aside className="sticky top-0 hidden h-svh w-64 shrink-0 flex-col border-r bg-black lg:flex">
        <Link href="/dashboard" aria-label="Dashboard" className="px-6 py-5"><Logo className="h-14" priority /></Link>
        <div className="flex-1 overflow-y-auto px-3 pb-6"><Items groups={props.groups} /></div>
        <div className="px-3 pb-4"><Account name={props.name} role={props.role} /></div>
      </aside>
      <div className="sticky top-0 z-header flex items-center justify-between border-b bg-black px-5 py-2.5 lg:hidden">
        <Link href="/dashboard" aria-label="Dashboard"><Logo className="h-11" /></Link>
        <D.Root open={open} onOpenChange={setOpen}>
          <D.Trigger aria-label="Open the menu" className="press grid h-11 w-11 place-items-center"><MenuIcon className="h-6 w-6" aria-hidden /></D.Trigger>
          <D.Portal>
            <D.Overlay className="overlay-in fixed inset-0 z-overlay bg-void/75" />
            <D.Content aria-describedby={undefined} className="drawer-in fixed inset-y-0 right-0 z-overlay flex w-[min(20rem,88vw)] flex-col bg-black p-3">
              <div className="flex items-center justify-between py-1 pl-3"><D.Title className="font-semibold">Dashboard</D.Title><D.Close aria-label="Close the menu" className="grid h-11 w-11 place-items-center"><X className="h-6 w-6" aria-hidden /></D.Close></div>
              <div className="flex-1 overflow-y-auto py-3"><Items groups={props.groups} /></div>
              <Account name={props.name} role={props.role} />
            </D.Content>
          </D.Portal>
        </D.Root>
      </div>
    </>
  );
}

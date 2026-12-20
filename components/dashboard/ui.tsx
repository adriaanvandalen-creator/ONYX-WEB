import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageHead({ title, children, action, back }: { title: ReactNode; children?: ReactNode; action?: ReactNode; back?: [string, string] }) {
  return (
    <div className="mb-7">
      {back && <Link href={back[0]} className="mb-3 inline-block text-link text-[0.95rem]">{back[1]}</Link>}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0"><h1 className="break-words text-[1.9rem] font-bold leading-tight">{title}</h1>{children && <div className="mt-1.5 max-w-[72ch] text-muted">{children}</div>}</div>
        {action && <div className="flex flex-wrap gap-2.5">{action}</div>}
      </div>
    </div>
  );
}

export function Panel({ title, action, children, className }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("min-w-0 border bg-black p-5 sm:p-6", className)}>
      {title && <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold">{title}</h2>{action}</div>}
      {children}
    </section>
  );
}

export function Stat({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) {
  return (
    <div className="border-l pl-5 first:border-l-0 first:pl-0 max-lg:border-l-0 max-lg:pl-0">
      <dt className="text-muted">{label}</dt>
      <dd className="mt-1 text-[1.75rem] font-bold leading-none">{value}</dd>
      {note && <dd className="mt-2 text-sm leading-snug text-muted">{note}</dd>}
    </div>
  );
}

export function Facts({ rows, className }: { rows: [string, ReactNode][]; className?: string }) {
  return (
    <dl className={cn("grid", className)}>
      {rows.map(([k, v]) => <div key={k} className="grid gap-x-4 border-t py-2.5 first:border-t-0 sm:grid-cols-[10.5rem_1fr]"><dt className="text-muted">{k}</dt><dd className="min-w-0 break-words">{v ?? <span className="text-muted">None</span>}</dd></div>)}
    </dl>
  );
}

export const Person = ({ user }: { user: { id: string; name: string | null; discordTag: string | null; email: string | null } }) => (
  <Link href={`/dashboard/players/${user.id}`} className="font-medium underline decoration-chrome-1/25 underline-offset-4 hover:decoration-chrome-1">{user.name ?? user.discordTag ?? user.email ?? "Unknown"}</Link>
);

export function LinkTabs({ label, tabs, current }: { label: string; tabs: { key: string; label: string; href: string; count?: number }[]; current: string }) {
  return (
    <nav aria-label={label} className="no-scrollbar relative mb-7 flex gap-1 overflow-x-auto border-b">
      {tabs.map((t) => (
        <Link key={t.key} href={t.href} scroll={false} aria-current={t.key === current ? "page" : undefined} className="relative whitespace-nowrap px-4 py-2.5 font-semibold text-muted transition-colors duration-micro after:absolute after:inset-x-4 after:-bottom-px after:h-0.5 after:bg-chrome-1 after:opacity-0 hover:text-text aria-[current]:text-text aria-[current]:after:opacity-100">
          {t.label}{Boolean(t.count) && <span className="tabular ml-2 bg-chrome-1 px-1.5 text-sm text-void">{t.count}</span>}
        </Link>
      ))}
    </nav>
  );
}

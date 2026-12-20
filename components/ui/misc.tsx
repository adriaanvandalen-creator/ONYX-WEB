import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse bg-chrome-1/[0.07]", className)} />;
}

export function EmptyState({ title, children, action, className }: { title: string; children?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("border border-dashed border-chrome-1/20 px-6 py-12", className)}>
      <p className="text-xl font-semibold text-text">{title}</p>
      {children && <div className="mt-2 max-w-prose leading-relaxed text-muted">{children}</div>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function Notice({ tone = "violet", title, children, className }: { tone?: "violet" | "gold" | "danger" | "success"; title?: string; children: ReactNode; className?: string }) {
  const c = { violet: "bg-chrome-1/[0.06]", gold: "bg-gold/15", danger: "bg-danger/15", success: "bg-success/15" }[tone];
  return (
    <div className={cn("px-4 py-3.5 text-[0.95rem] leading-relaxed text-text/90", c, className)}>
      {title && <p className="mb-0.5 font-semibold text-text">{title}</p>}
      {children}
    </div>
  );
}

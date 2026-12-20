import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const TONES = {
  violet: "border-chrome-1/25 bg-chrome-1/[0.07] text-text",
  magenta: "border-magenta/40 bg-magenta/15 text-magenta brightness-125",
  gold: "border-gold/50 bg-gold/15 text-gold",
  success: "border-success/50 bg-success/15 text-success brightness-125",
  danger: "border-danger/50 bg-danger/15 text-danger brightness-125",
  muted: "border-muted/35 bg-muted/10 text-muted",
} as const;
export type Tone = keyof typeof TONES;

export function Badge({ tone = "violet", className, ...props }: HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap border px-2.5 py-0.5 text-xs font-semibold", TONES[tone], className)} {...props} />;
}

const STATUS_TONE: Record<string, Tone> = {
  ACTIVE: "success", PAID: "success", SUCCEEDED: "success", APPROVED: "success", INSTALLED: "success", PUBLISHED: "success", RESOLVED: "success", COMPLETED: "success",
  PENDING: "violet", OPEN: "magenta", SCHEDULED: "violet", CHANGES_REQUESTED: "gold", PAST_DUE: "gold", REFUND_PENDING: "gold", PARTIALLY_REFUNDED: "gold",
  CANCELLED: "muted", EXPIRED: "muted", DRAFT: "muted", CLOSED: "muted", REFUNDED: "muted",
  FAILED: "danger", DENIED: "danger", REJECTED: "danger",
};
export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const label = status.replace(/_/g, " ").toLowerCase();
  return <Badge tone={STATUS_TONE[status] ?? "violet"} className={className}>{label[0].toUpperCase() + label.slice(1)}</Badge>;
}

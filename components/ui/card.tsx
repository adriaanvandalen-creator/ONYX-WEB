import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, gold, ...props }: HTMLAttributes<HTMLDivElement> & { gold?: boolean }) {
  return <div className={cn("cut p-6", gold && "cut-gold", className)} {...props} />;
}
export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn("text-lg font-semibold text-text", className)} {...props} />;
}
export function CardDescription({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("mt-1 text-sm text-muted", className)} {...props} />;
}

import Image from "next/image";
import { cn } from "@/lib/utils";

/** The supplied ONYX RP badge. */
export function Logo({ className, priority }: { className?: string; priority?: boolean }) {
  return <Image src="/brand/logo-sm.webp" alt="ONYX RP" width={320} height={247} sizes="104px" priority={priority} className={cn("h-14 w-auto", className)} />;
}

/** South African flag, simplified for small sizes. */
export function FlagZA({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 90 60" role="img" aria-label="South African flag" className={cn("h-3.5 w-auto shrink-0 rounded-[2px] ring-1 ring-chrome-1/20", className)}>
      <path fill="#E03C31" d="M0 0h90v30H0z" /><path fill="#001489" d="M0 30h90v30H0z" />
      <path fill="#fff" d="M0 0h9l39 20h42v20H48L9 60H0z" /><path fill="#007749" d="M0 0 45 24h45v12H45L0 60V49l28-19L0 11z" />
      <path fill="#FFB81C" d="M0 10 30 30 0 50z" /><path fill="#000" d="M0 15 22.5 30 0 45z" />
    </svg>
  );
}

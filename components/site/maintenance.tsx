import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FULL_SCREEN } from "@/lib/photo-sizes";

/**
 * Full-screen photograph with a short message: maintenance, 404 and errors.
 * `inside` is for pages that already have the site header around them.
 */
export function Stage({ title, children, code, inside }: { title: string; children: ReactNode; code?: string; inside?: boolean }) {
  const Tag = inside ? "div" : "main";
  return (
    <Tag className={cn("relative flex min-h-svh flex-col overflow-hidden", inside ? "justify-end" : "justify-between")}>
      <Image src="/photos/streetlights-fog.webp" alt="" fill priority sizes={FULL_SCREEN} className="object-cover" />
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(rgb(var(--onyx-void-rgb)/0.35),rgb(var(--onyx-void-rgb)/0.35)_40%,rgb(var(--onyx-void-rgb)/0.92))]" />
      {!inside && <div className="container relative pt-8"><Link href="/" aria-label="ONYX RP home" className="inline-block"><Logo className="h-20" /></Link></div>}
      <div className="container relative pb-16 pt-24">
        {code && <p className="tabular text-text/80">{code}</p>}
        <h1 className="display mt-2 text-[clamp(3rem,10vw,7.5rem)] text-chrome-1">{title}</h1>
        <div className="mt-5 max-w-[56ch] text-[1.15rem] leading-relaxed text-text">{children}</div>
      </div>
    </Tag>
  );
}

export function NotFoundStage({ inside }: { inside?: boolean }) {
  return (
    <Stage title="Wrong turn" code="404" inside={inside}>
      <p>There is nothing at this address. The page may have moved, or the link has a typo.</p>
      <div className="mt-8 flex flex-wrap gap-3"><Button asChild><Link href="/">Go to the home page</Link></Button><Button asChild variant="outline"><Link href="/support">Ask for help</Link></Button></div>
    </Stage>
  );
}

export function Maintenance({ message, name, inviteUrl }: { message: string; name: string; inviteUrl: string }) {
  return (
    <Stage title={`${name} will be back soon`}>
      <p>{message}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        {inviteUrl && <Button asChild><a href={inviteUrl}>Updates on Discord</a></Button>}
        <Button asChild variant="outline"><Link href="/signin?callbackUrl=/">Staff sign in</Link></Button>
      </div>
    </Stage>
  );
}

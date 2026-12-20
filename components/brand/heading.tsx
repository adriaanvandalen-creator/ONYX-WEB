import Image from "next/image";
import type { ReactNode } from "react";
import { Reveal } from "@/components/motion/reveal";
import { HeroCopy, HeroPhoto } from "@/components/motion/scroll-fx";
import { SplitText } from "@/components/motion/split-text";
import { cn } from "@/lib/utils";
import { PAGE_HEADER } from "@/lib/photo-sizes";

const SIZES = { xl: "text-[clamp(3rem,8vw,6.5rem)]", lg: "text-[clamp(2.4rem,5.2vw,4.25rem)]", md: "text-[clamp(1.9rem,3.6vw,2.9rem)]" };

export function SectionHeading({ title, intro, size = "lg", as = "h2", auto, className }: { title: string; intro?: ReactNode; size?: keyof typeof SIZES; as?: "h1" | "h2"; auto?: boolean; className?: string }) {
  return (
    <div className={className}>
      <SplitText text={title} as={as} by="word" auto={auto} className={cn("display text-chrome-1", SIZES[size])} />
      {intro && <Reveal delay={120}><div className="mt-4 max-w-[58ch] text-[1.1rem] leading-relaxed text-text/80">{intro}</div></Reveal>}
    </div>
  );
}

/** Opening block for inner pages: a wide photograph with the page title on it. */
export function PageHero({ title, intro, image, position = "50% 50%", children }: { title: string; intro?: ReactNode; image?: string; position?: string; children?: ReactNode }) {
  return (
    <header className={cn("relative flex flex-col justify-end overflow-hidden", image ? "min-h-[min(66svh,620px)] pb-10 pt-[calc(var(--header-h)+5rem)] md:pb-14" : "pb-10 pt-[calc(var(--header-h)+4rem)]")}>
      {image && (
        <>
          <HeroPhoto><Image src={image} alt="" fill priority sizes={PAGE_HEADER} className="shot-in object-cover" style={{ objectPosition: position }} /></HeroPhoto>
          <div aria-hidden className="absolute inset-0 bg-[linear-gradient(rgb(var(--onyx-void-rgb)/0.55),transparent_32%,rgb(var(--onyx-void-rgb)/0.5)_62%,var(--onyx-void))]" />
        </>
      )}
      <HeroCopy className="container relative">
        <SectionHeading as="h1" auto size="xl" title={title} intro={intro} />
        {children}
      </HeroCopy>
    </header>
  );
}

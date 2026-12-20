import Image from "next/image";
import { Drift } from "@/components/motion/scroll-fx";
import type { PublicFeature } from "@/lib/data/public";
import { cn } from "@/lib/utils";

export function FeatureCard({ feature, className, priority }: { feature: PublicFeature; className?: string; priority?: boolean }) {
  return (
    <article className={cn("group", className)}>
      <div className="relative aspect-[3/2] max-h-[50svh] w-full overflow-hidden bg-panel">
        <Drift><Image src={feature.image} alt="" fill sizes="(max-width: 768px) 100vw, 720px" priority={priority} className="photo object-cover" /></Drift>
      </div>
      <h3 className="mt-5 text-2xl font-semibold text-text">{feature.title}</h3>
      <p className="mt-2 max-w-[52ch] leading-relaxed text-text/75">{feature.body}</p>
    </article>
  );
}

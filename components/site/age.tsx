import { MIN_AGE } from "@/lib/age";
import { cn } from "@/lib/utils";

/** The age limit as a solid sign, the way it looks on a game box. */
export function AgeMark({ className }: { className?: string }) {
  return <span aria-hidden className={cn("display inline-grid h-7 shrink-0 place-items-center bg-chrome-1 px-1.5 text-[1.05rem] font-normal leading-none tracking-[0.02em] text-void", className)}>{MIN_AGE}+</span>;
}

/** The sign with the rule written out, for pages where somebody decides to join. */
export function AgeNotice({ className }: { className?: string }) {
  return (
    <p className={cn("flex items-center gap-4", className)}>
      <AgeMark className="h-14 px-3 text-[2rem]" />
      <span className="max-w-[34ch] text-[1.1rem] leading-snug text-text"><strong className="font-semibold">ONYX RP is an {MIN_AGE}+ server.</strong> You must be {MIN_AGE} or older to apply and to play.</span>
    </p>
  );
}

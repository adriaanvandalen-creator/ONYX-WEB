import { Skeleton } from "@/components/ui/misc";

export default function Loading() {
  return (
    <div className="container pb-24 pt-[calc(var(--header-h)+4rem)]" aria-busy="true">
      <Skeleton className="h-14 w-72" />
      <Skeleton className="mt-8 h-11 w-full max-w-xl" />
      <div className="mt-10 grid gap-5 lg:grid-cols-[1.4fr_1fr]"><Skeleton className="h-72" /><Skeleton className="h-72" /></div>
    </div>
  );
}

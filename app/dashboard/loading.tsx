import { Skeleton } from "@/components/ui/misc";

export default function Loading() {
  return <div role="status" aria-label="Loading"><Skeleton className="h-9 w-56" /><Skeleton className="mt-8 h-11 w-full max-w-2xl" /><Skeleton className="mt-5 h-[420px] w-full" /></div>;
}

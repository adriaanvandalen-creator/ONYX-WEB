import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function DashboardNotFound() {
  return (
    <div className="max-w-xl py-10">
      <h1 className="text-[1.9rem] font-semibold">That record is gone</h1>
      <p className="mt-3 text-muted">It was deleted, or the link is wrong.</p>
      <Button asChild className="mt-6"><Link href="/dashboard">Back to the overview</Link></Button>
    </div>
  );
}

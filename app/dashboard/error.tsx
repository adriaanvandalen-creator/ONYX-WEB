"use client";

import type { ErrorProps } from "@/components/site/error-stage";
import { Button } from "@/components/ui/button";

export default function DashboardError({ error, reset }: ErrorProps) {
  return (
    <div className="max-w-xl py-10">
      <h1 className="text-[1.9rem] font-semibold">This screen did not load</h1>
      <p className="mt-3 text-muted">Nothing was changed. Try again, and if it keeps happening give the developer this reference: <span className="tabular text-text">{error.digest ?? "none"}</span></p>
      <Button className="mt-6" onClick={reset}>Try again</Button>
    </div>
  );
}

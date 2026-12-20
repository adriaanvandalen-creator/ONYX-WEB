"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";

/** Waits for the gateway's confirmation, then reloads the page into its finished state. */
export function WaitForPayment({ reference }: { reference: string }) {
  const router = useRouter();
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    let stop = false, tries = 0, timer = 0;
    const check = async () => {
      try { if ((await api<{ status: string }>(`/api/checkout/status?ref=${encodeURIComponent(reference)}`)).status !== "PENDING") { router.refresh(); return; } } catch { /* Try again on the next round. */ }
      tries++;
      if (tries === 8) setSlow(true);
      if (!stop && tries < 60) timer = window.setTimeout(check, tries < 10 ? 2000 : 6000);
    };
    timer = window.setTimeout(check, 1500);
    return () => { stop = true; window.clearTimeout(timer); };
  }, [reference, router]);
  return (
    <div role="status" className="max-w-[56ch] text-[1.15rem] leading-relaxed">
      <span aria-hidden className="relative mb-6 block h-1 w-56 overflow-hidden bg-chrome-1/15"><span className="wait-bar absolute inset-y-0 left-0 w-1/3 bg-chrome-1" /></span>
      {slow ? "This is taking longer than usual. Your bank may still be busy. You can close this page: we will email you as soon as the payment is confirmed." : "Waiting for your bank to confirm. This normally takes a few seconds."}
    </div>
  );
}

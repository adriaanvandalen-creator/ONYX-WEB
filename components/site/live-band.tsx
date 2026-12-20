"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { MIN_AGE } from "@/lib/age";
import { useServerStatus } from "./server-status";

export function LiveBand() {
  const s = useServerStatus();
  const online = s?.state === "online";
  const wait = <span className="text-muted">…</span>;
  const none = <span className="text-base font-medium text-muted">Unavailable</span>;
  if (s?.state === "unconfigured")
    return (
      <section aria-label="How to join" className="container relative z-10 -mt-px">
        <div className="flex flex-wrap items-center justify-between gap-6 border-y py-7">
          <div>
            <p className="text-2xl font-semibold text-text">Ready to play?</p>
            <p className="mt-1 text-muted">You must be {MIN_AGE} or older. Install FiveM, send in your application and connect.</p>
          </div>
          <Button asChild><Link href="/join">How to join</Link></Button>
        </div>
      </section>
    );
  return (
    <section aria-label="Live server status" className="container relative z-10 -mt-px">
      <div className="grid gap-x-8 border-y sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1.5fr_auto]" aria-live="polite">
        <Cell label="Players online">{!s ? wait : online ? <>{s.players}<span className="text-muted"> / {s.maxPlayers}</span></> : none}</Cell>
        <Cell label="In the queue">{!s ? wait : online ? (s.queue ?? <span className="text-base font-medium text-muted">Not reported</span>) : none}</Cell>
        <Cell label="Uptime">{!s ? wait : online ? (s.uptime ?? <span className="text-base font-medium text-muted">Not reported</span>) : none}</Cell>
        <Cell label="Server address">
          {s?.address ? <span className="flex flex-wrap items-center gap-x-1"><span className="break-all text-lg">{s.address}</span><CopyButton value={s.address} label="Copy address" iconOnly /></span> : !s ? wait : <span className="text-base font-medium text-muted">Announced on Discord</span>}
        </Cell>
        <div className="flex items-center py-6 sm:col-span-2 lg:col-span-1">
          {s?.connectUrl ? <Button asChild className="w-full"><a href={s.connectUrl}>Connect now</a></Button> : <Button asChild variant="outline" className="w-full"><Link href="/join">How to join</Link></Button>}
        </div>
      </div>
    </section>
  );
}

function Cell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 py-6">
      <p className="text-muted">{label}</p>
      <div className="tabular mt-0.5 text-[1.7rem] font-bold text-text">{children}</div>
    </div>
  );
}

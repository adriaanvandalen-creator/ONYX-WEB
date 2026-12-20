"use client";

import { cn } from "@/lib/utils";
import { useServerStatus } from "./server-status";

export function StatusPill({ className }: { className?: string }) {
  const s = useServerStatus();
  // Nothing to say until there is an answer, or while no server address is set.
  if (!s || s.state === "unconfigured") return null;
  const online = s.state === "online";
  const label = online ? `${s.players}/${s.maxPlayers} online` : "Status unavailable";
  return (
    <span className={cn("tabular inline-flex items-center gap-2.5 whitespace-nowrap text-[0.95rem] font-medium text-chrome-1", className)} aria-live="polite">
      <span className="relative flex h-2 w-2">
        {online && <span className="pulse-dot absolute inset-0 rounded-full bg-success" />}
        <span className={cn("relative h-2 w-2 rounded-full", online ? "bg-success" : "bg-muted")} />
      </span>
      {label}
    </span>
  );
}

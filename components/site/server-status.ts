"use client";

import { useSyncExternalStore } from "react";
import type { ServerStatus } from "@/lib/fivem";

/** One poller shared by the header pill and the live band. Runs only while something is listening. */
let snapshot: ServerStatus | null = null;
let timer: number | undefined;
const listeners = new Set<() => void>();

async function poll() {
  if (!document.hidden) {
    try {
      const res = await fetch("/api/server-status");
      if (res.ok) snapshot = await res.json();
    } catch {
      // Keep the last known state; the next poll tries again.
    }
    listeners.forEach((l) => l());
  }
  timer = window.setTimeout(poll, 30_000);
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  if (listeners.size === 1) poll();
  return () => {
    listeners.delete(cb);
    if (!listeners.size) window.clearTimeout(timer);
  };
}

/** Null until the first answer arrives. */
export const useServerStatus = () => useSyncExternalStore(subscribe, () => snapshot, () => null);

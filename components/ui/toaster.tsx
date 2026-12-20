"use client";

import { Toaster as Sonner } from "sonner";

export function Toaster() {
  return (
    <Sonner
      position="bottom-right"
      toastOptions={{ unstyled: true, classNames: { toast: "flex w-full items-start gap-3 border border-line bg-panel px-4 py-3.5 text-sm text-text shadow-2xl shadow-void", title: "font-semibold", description: "text-muted", success: "!border-success/60", error: "!border-danger/70", closeButton: "text-muted" } }}
    />
  );
}

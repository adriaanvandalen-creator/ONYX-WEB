"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function CopyButton({ value, label = "Copy", className, iconOnly }: { value: string; label?: string; className?: string; iconOnly?: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={iconOnly ? label : undefined}
      onClick={async () => {
        try { await navigator.clipboard.writeText(value); } catch { return; }
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1600);
      }}
      className={cn("inline-flex items-center gap-2 px-2 py-1.5 text-sm font-medium text-text transition-colors duration-micro hover:text-chrome-1", className)}
    >
      {copied ? <Check className="pop-in h-4 w-4 text-success" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
      {!iconOnly && (copied ? "Copied" : label)}
      <span aria-live="polite" className="sr-only">{copied ? "Copied to clipboard" : ""}</span>
    </button>
  );
}

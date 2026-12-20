"use client";

import * as D from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useMotion } from "@/components/motion/motion-provider";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Field, Input } from "./input";

export const DialogClose = D.Close;

function LockScroll() {
  const { lock } = useMotion();
  useEffect(() => { lock(true); return () => lock(false); }, [lock]);
  return null;
}

interface ShellProps { open?: boolean; onOpenChange?: (open: boolean) => void; trigger?: ReactNode; title: ReactNode; description?: ReactNode; children: ReactNode; className?: string }

/** Centred modal. */
export function Dialog({ open, onOpenChange, trigger, title, description, children, className }: ShellProps) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <D.Trigger asChild>{trigger}</D.Trigger>}
      <D.Portal>
        <D.Overlay className="overlay-in fixed inset-0 z-overlay bg-void/75 backdrop-blur-sm" />
        <D.Content {...(description ? {} : { "aria-describedby": undefined })} className={cn("cut cut-solid panel-in fixed left-1/2 top-1/2 z-overlay max-h-[88svh] w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto p-6 sm:p-8", className)}>
          <LockScroll />
          <D.Title className="pr-8 text-xl font-semibold text-text">{title}</D.Title>
          {description && <D.Description asChild><div className="mt-2 text-sm leading-relaxed text-muted">{description}</div></D.Description>}
          <div className="mt-5">{children}</div>
          <D.Close className="absolute right-4 top-4 grid h-9 w-9 place-items-center text-muted hover:text-text" aria-label="Close"><X className="h-5 w-5" /></D.Close>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

/** Right-hand drawer, used for dashboard create and edit forms. */
export function Drawer({ open, onOpenChange, trigger, title, description, children, className }: ShellProps) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <D.Trigger asChild>{trigger}</D.Trigger>}
      <D.Portal>
        <D.Overlay className="overlay-in fixed inset-0 z-overlay bg-void/70 backdrop-blur-sm" />
        <D.Content {...(description ? {} : { "aria-describedby": undefined })} className={cn("drawer-in fixed inset-y-0 right-0 z-overlay flex w-full max-w-xl flex-col border-l border-line bg-panel", className)}>
          <LockScroll />
          <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
            <div>
              <D.Title className="text-xl font-semibold text-text">{title}</D.Title>
              {description && <D.Description className="mt-1 text-sm text-muted">{description}</D.Description>}
            </div>
            <D.Close className="grid h-9 w-9 shrink-0 place-items-center text-muted hover:text-text" aria-label="Close"><X className="h-5 w-5" /></D.Close>
          </div>
          <div className="flex-1 overflow-y-auto px-6 py-6">{children}</div>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

/**
 * Confirmation step. With `phrase`, the action stays locked until that word is
 * typed. Every destructive dashboard action uses it.
 */
export function ConfirmDialog({ trigger, title, description, phrase, confirmLabel, danger = true, onConfirm, children, open: controlled, onOpenChange }: {
  trigger?: ReactNode; title: string; description: ReactNode; phrase?: string; confirmLabel: string; danger?: boolean; onConfirm: () => Promise<unknown> | unknown; children?: ReactNode; open?: boolean; onOpenChange?: (o: boolean) => void;
}) {
  const [inner, setInner] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const open = controlled ?? inner;
  const setOpen = (o: boolean) => { setInner(o); onOpenChange?.(o); if (!o) setTyped(""); };
  const ready = !phrase || typed.trim().toUpperCase() === phrase.toUpperCase();
  return (
    <Dialog open={open} onOpenChange={setOpen} trigger={trigger} title={title} description={description}>
      <form
        className="grid gap-5"
        onSubmit={async (e) => {
          e.preventDefault();
          // React passes events from a dialog to the form it was opened in.
          e.stopPropagation();
          if (!ready || busy) return;
          setBusy(true);
          try { if ((await onConfirm()) !== false) setOpen(false); } finally { setBusy(false); }
        }}
      >
        {children}
        {phrase && <Field label={<>Type <strong className="text-text">{phrase}</strong> to confirm</>}><Input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="characters" /></Field>}
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="ghost" onClick={() => setOpen(false)}>Keep as is</Button>
          <Button type="submit" variant={danger ? "danger" : "primary"} disabled={!ready} loading={busy}>{confirmLabel}</Button>
        </div>
      </form>
    </Dialog>
  );
}

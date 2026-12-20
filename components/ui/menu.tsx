"use client";

import * as M from "@radix-ui/react-dropdown-menu";
import * as T from "@radix-ui/react-tooltip";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Menu({ trigger, children, align = "end" }: { trigger: ReactNode; children: ReactNode; align?: "start" | "end" }) {
  return (
    <M.Root modal={false}>
      <M.Trigger asChild>{trigger}</M.Trigger>
      <M.Portal>
        <M.Content align={align} sideOffset={8} className="overlay-in z-overlay min-w-52 border border-line bg-panel p-1.5 shadow-2xl shadow-void">{children}</M.Content>
      </M.Portal>
    </M.Root>
  );
}
export function MenuItem({ className, danger, ...props }: M.DropdownMenuItemProps & { danger?: boolean }) {
  return <M.Item className={cn("flex cursor-pointer select-none items-center gap-2.5 px-3 py-2 text-sm text-text outline-none data-[disabled]:pointer-events-none data-[highlighted]:bg-violet/20 data-[disabled]:opacity-40", danger && "text-danger brightness-125 data-[highlighted]:bg-danger/20", className)} {...props} />;
}
export const MenuSeparator = () => <M.Separator className="my-1.5 h-px bg-line" />;

export function Tooltip({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <T.Provider delayDuration={250}>
      <T.Root>
        <T.Trigger asChild>{children}</T.Trigger>
        <T.Portal><T.Content sideOffset={6} className="overlay-in z-overlay max-w-64 border border-line bg-panel px-3 py-1.5 text-xs leading-relaxed text-text">{label}</T.Content></T.Portal>
      </T.Root>
    </T.Provider>
  );
}

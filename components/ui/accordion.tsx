"use client";

import * as A from "@radix-ui/react-accordion";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const Accordion = A.Root;
export function AccordionItem({ value, title, children, className, id, aside }: { value: string; title: ReactNode; children: ReactNode; className?: string; id?: string; aside?: ReactNode }) {
  return (
    <A.Item value={value} id={id} className={cn("scroll-mt-28 border-b border-line", className)}>
      <div className="flex items-center gap-2">
        <A.Header className="flex-1">
          <A.Trigger className="group flex w-full items-center justify-between gap-4 py-4 text-left text-[1.15rem] font-semibold text-text">
            <span className="min-w-0">{title}</span>
            <ChevronDown aria-hidden className="h-5 w-5 shrink-0 text-muted transition-transform duration-300 group-data-[state=open]:rotate-180" />
          </A.Trigger>
        </A.Header>
        {aside}
      </div>
      <A.Content className="acc"><div><div className="pb-5 pr-8 leading-relaxed text-text/80">{children}</div></div></A.Content>
    </A.Item>
  );
}

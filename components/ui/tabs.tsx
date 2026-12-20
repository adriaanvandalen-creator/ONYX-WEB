"use client";

import * as T from "@radix-ui/react-tabs";
import { cn } from "@/lib/utils";

export const Tabs = T.Root;
export const TabsContent = ({ className, ...p }: T.TabsContentProps) => <T.Content className={cn("mt-8 focus-visible:outline-none", className)} {...p} />;
export const TabsList = ({ className, ...p }: T.TabsListProps) => <T.List className={cn("no-scrollbar flex gap-1 overflow-x-auto border-b border-line", className)} {...p} />;
export const TabsTrigger = ({ className, ...p }: T.TabsTriggerProps) => (
  <T.Trigger className={cn("relative whitespace-nowrap px-4 py-3 text-sm font-semibold text-muted transition-colors duration-micro hover:text-text data-[state=active]:text-chrome-1 after:absolute after:inset-x-3 after:bottom-[-1px] after:h-0.5 after:origin-left after:scale-x-0 after:bg-violet after:transition-transform data-[state=active]:after:scale-x-100", className)} {...p} />
);

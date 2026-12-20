"use client";

import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { Check } from "lucide-react";
import { forwardRef } from "react";
import { cn } from "@/lib/utils";

export const Switch = forwardRef<HTMLButtonElement, SwitchPrimitive.SwitchProps>(function Switch({ className, ...props }, ref) {
  return (
    <SwitchPrimitive.Root ref={ref} className={cn("relative h-6 w-11 shrink-0 border border-chrome-1/30 bg-black transition-colors duration-micro data-[state=checked]:bg-purple disabled:opacity-50", className)} {...props}>
      <SwitchPrimitive.Thumb className="block h-4 w-4 translate-x-1 bg-chrome-2 transition-transform duration-200 ease-snap data-[state=checked]:translate-x-[1.35rem] data-[state=checked]:bg-chrome-1" />
    </SwitchPrimitive.Root>
  );
});

export const Checkbox = forwardRef<HTMLButtonElement, CheckboxPrimitive.CheckboxProps>(function Checkbox({ className, ...props }, ref) {
  return (
    <CheckboxPrimitive.Root ref={ref} className={cn("grid h-5 w-5 shrink-0 place-items-center border border-chrome-1/40 bg-black transition-colors duration-micro data-[state=checked]:bg-purple aria-[invalid=true]:border-danger", className)} {...props}>
      <CheckboxPrimitive.Indicator className="pop-in"><Check className="h-3.5 w-3.5 text-chrome-1" strokeWidth={3} /></CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
});

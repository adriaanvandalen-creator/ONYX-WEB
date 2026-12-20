import { Slot, Slottable } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap border border-transparent press font-semibold disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-purple text-chrome-1 hover:bg-[color-mix(in_srgb,var(--onyx-purple)_82%,var(--onyx-chrome-1))]",
        light: "bg-chrome-1 text-void hover:bg-chrome-2",
        outline: "border-chrome-1/35 text-text hover:border-chrome-1 hover:bg-chrome-1 hover:text-void",
        ghost: "text-text hover:bg-chrome-1/10",
        danger: "border-danger/60 text-[color-mix(in_srgb,var(--onyx-danger)_70%,var(--onyx-chrome-1))] hover:bg-danger hover:text-chrome-1",
        gold: "bg-gold text-void hover:bg-[color-mix(in_srgb,var(--onyx-gold)_82%,var(--onyx-chrome-1))]",
      },
      size: { sm: "h-9 px-3.5 text-[0.9rem]", md: "h-11 px-5 text-base", lg: "h-[3.25rem] px-7 text-[1.1rem]", icon: "h-10 w-10" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button({ className, variant, size, asChild, loading, disabled, children, type, ...props }, ref) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp ref={ref} type={asChild ? undefined : (type ?? "button")} className={cn(buttonVariants({ variant, size }), className)} disabled={asChild ? undefined : disabled || loading} aria-busy={loading || undefined} {...props}>
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      <Slottable>{children}</Slottable>
    </Comp>
  );
});

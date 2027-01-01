import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-gradient-to-r from-indigo-500 via-indigo-500 to-cyan-500 text-white shadow-lg shadow-indigo-500/25 hover:brightness-110 active:scale-[0.99]",
        secondary:
          "bg-slate-800/80 text-slate-100 border border-slate-700/70 hover:bg-slate-800 hover:border-slate-600",
        outline:
          "border border-slate-700/80 bg-slate-900/50 text-slate-200 hover:bg-slate-800/70 hover:text-white",
        ghost: "text-slate-300 hover:bg-slate-800/60 hover:text-white",
        destructive:
          "bg-rose-500/90 text-white shadow-md shadow-rose-500/20 hover:bg-rose-500",
        success:
          "bg-emerald-500/90 text-white shadow-md shadow-emerald-500/20 hover:bg-emerald-500",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-lg px-3 text-xs",
        lg: "h-12 rounded-xl px-6 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };

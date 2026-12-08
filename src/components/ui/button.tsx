import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-emerald-800 text-white shadow-sm hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600",
        gold: "bg-amber-500 text-emerald-950 shadow-sm hover:bg-amber-400 font-bold",
        outline:
          "border border-emerald-800/25 bg-white text-emerald-900 hover:bg-emerald-50 dark:border-emerald-400/25 dark:bg-emerald-950/40 dark:text-emerald-100 dark:hover:bg-emerald-900/40",
        ghost:
          "text-emerald-900 hover:bg-emerald-50 dark:text-emerald-100 dark:hover:bg-emerald-900/40",
        destructive: "bg-red-600 text-white hover:bg-red-700",
      },
      size: {
        default: "h-10 px-5 py-2",
        sm: "h-9 rounded-lg px-3.5 text-xs",
        lg: "h-12 rounded-2xl px-7 text-base",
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
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = "Button";

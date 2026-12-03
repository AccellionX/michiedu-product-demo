import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-michi-accent focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "rounded-full bg-michi-accent text-white shadow-cta hover:bg-michi-accent-strong min-h-[52px] px-8 text-base",
        navy:
          "rounded-[10px] bg-michi-navy text-white hover:bg-michi-brand min-h-10 px-4 text-[13.5px]",
        secondary:
          "rounded-full bg-michi-soft text-michi-accent-strong hover:bg-michi-accent-muted min-h-11 px-6",
        outline:
          "rounded-full border border-michi-border-strong bg-white text-michi-navy hover:bg-michi-wash min-h-11 px-6",
        ghost:
          "rounded-lg text-michi-muted hover:text-michi-navy hover:bg-michi-wash min-h-10 px-3",
        link: "text-michi-navy underline underline-offset-4 decoration-2 hover:text-michi-accent px-0",
        danger:
          "rounded-full bg-michi-danger text-white hover:opacity-90 min-h-11 px-6",
      },
      size: {
        default: "",
        sm: "min-h-9 px-4 text-sm rounded-full",
        lg: "min-h-14 px-10 text-lg",
        icon: "h-10 w-10 rounded-full p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

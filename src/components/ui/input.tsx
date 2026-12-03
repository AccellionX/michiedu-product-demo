import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => (
  <input
    type={type}
    className={cn(
      "flex h-12 w-full rounded-xl border border-michi-border-strong bg-white px-4 text-base text-michi-navy placeholder:text-michi-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-michi-accent",
      className,
    )}
    ref={ref}
    {...props}
  />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    className={cn(
      "flex min-h-28 w-full rounded-xl border border-michi-border-strong bg-white px-4 py-3 text-base text-michi-navy placeholder:text-michi-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-michi-accent",
      className,
    )}
    ref={ref}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export function Label({
  className,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("mb-2 block text-sm font-bold text-michi-navy", className)}
      {...props}
    />
  );
}

import { cn } from "@/lib/utils";

export function Badge({
  className,
  children,
  tone = "default",
}: {
  className?: string;
  children: React.ReactNode;
  tone?: "default" | "gold" | "mint" | "warm" | "danger" | "muted";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-3 py-1 text-xs font-bold tracking-wide",
        tone === "default" && "bg-michi-soft text-michi-accent-strong",
        tone === "gold" && "bg-michi-amber-bg text-[var(--michi-amber-ink)]",
        tone === "mint" && "bg-michi-mint text-[var(--michi-mint-ink)]",
        tone === "warm" && "bg-michi-warm text-michi-navy",
        tone === "danger" && "bg-[var(--michi-danger-soft)] text-michi-danger",
        tone === "muted" && "bg-michi-surface-subtle text-michi-muted",
        className,
      )}
    >
      {children}
    </span>
  );
}

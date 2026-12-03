import { cn } from "@/lib/utils";

export function MichiMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn("h-8 w-8 rounded-[10px]", className)}
      aria-hidden
    >
      <rect width="32" height="32" rx="10" fill="#14294b" />
      <path
        d="M7 21 L12 12 L16 18 L20 10 L25 21"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="25" cy="21" r="1.6" fill="#e8a33d" />
    </svg>
  );
}

export function MichiLogo({
  className,
  wordmarkClassName,
}: {
  className?: string;
  wordmarkClassName?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <MichiMark />
      <span
        className={cn(
          "font-display text-[19px] font-extrabold tracking-tight text-michi-navy",
          wordmarkClassName,
        )}
      >
        MichiEdu
      </span>
    </span>
  );
}

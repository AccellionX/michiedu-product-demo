"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const links = [
  { href: "/dashboard" as const, key: "dashboard" as const },
  { href: "/dashboard/lessons" as const, key: "lessons" as const },
  { href: "/dashboard/summaries" as const, key: "summaries" as const },
  { href: "/dashboard/billing" as const, key: "billing" as const },
  { href: "/dashboard/consultation" as const, key: "consultation" as const },
];

export function DashboardNav() {
  const t = useTranslations("nav");
  const pathname = usePathname();

  return (
    <nav
      className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      aria-label="Dashboard"
    >
      {links.map((link) => {
        const active =
          link.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "shrink-0 rounded-full border px-4 py-2 text-sm font-bold transition",
              active
                ? "border-michi-accent bg-michi-soft text-michi-accent-strong"
                : "border-michi-border bg-white text-michi-muted hover:border-michi-border-strong hover:text-michi-navy",
            )}
          >
            {t(link.key)}
          </Link>
        );
      })}
    </nav>
  );
}
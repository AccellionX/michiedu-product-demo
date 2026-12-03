"use client";

import { Menu, X } from "lucide-react";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { MichiLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const locales = [
  { code: "en", label: "EN" },
  { code: "ja", label: "JA" },
  { code: "zh", label: "中文" },
] as const;

export function SiteHeader() {
  const t = useTranslations("nav");
  const tc = useTranslations("common");
  const locale = useLocale();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const links = [
    { href: "/tutors" as const, label: t("tutors") },
    { href: "/dashboard" as const, label: t("dashboard") },
    { href: "/dashboard/billing" as const, label: t("billing") },
    { href: "/automation" as const, label: t("automation") },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-michi-border/80 bg-white/90 backdrop-blur-md">
      <div className="michi-container flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label="MichiEdu home" className="shrink-0">
          <MichiLogo />
        </Link>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Main">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "text-sm font-semibold text-michi-muted transition hover:text-michi-navy",
                pathname.startsWith(link.href) && "text-michi-navy",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1 text-[13px] font-bold text-michi-muted">
            {locales.map((item, i) => (
              <span key={item.code} className="inline-flex items-center gap-1">
                {i > 0 && <span className="text-michi-border-strong">/</span>}
                <Link
                  href={pathname || "/"}
                  locale={item.code}
                  className={cn(
                    "px-1 py-0.5",
                    locale === item.code &&
                      "text-michi-navy underline decoration-2 underline-offset-4",
                  )}
                  aria-current={locale === item.code ? "page" : undefined}
                >
                  {item.label}
                </Link>
              </span>
            ))}
          </div>

          <Button asChild variant="navy" className="hidden sm:inline-flex">
            <Link href="/signup">{t("signup")}</Link>
          </Button>

          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-michi-border-strong text-michi-navy md:hidden"
            aria-expanded={open}
            aria-label="Menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-michi-border bg-white md:hidden">
          <div className="michi-container flex flex-col gap-1 py-3">
            <p className="px-2 pb-2 text-xs font-bold uppercase tracking-wider text-michi-subtle">
              {tc("demoBadge")}
            </p>
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-lg px-3 py-3 text-base font-semibold text-michi-navy hover:bg-michi-wash"
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/signup"
              className="rounded-lg px-3 py-3 text-base font-semibold text-michi-accent"
              onClick={() => setOpen(false)}
            >
              {t("signup")}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

"use client";

import { Compass } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const items = [
  { key: "parent" as const, href: "/dashboard" as const },
  { key: "discovery" as const, href: "/tutors" as const },
  { key: "booking" as const, href: "/tutors/jack-po" as const },
  { key: "billing" as const, href: "/dashboard/billing" as const },
  { key: "automation" as const, href: "/automation" as const },
];

export function DemoNav() {
  const t = useTranslations("demoNav");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-5 left-4 z-50 sm:left-auto sm:right-5">
      <div className="relative">
        {open && (
          <div className="absolute bottom-14 left-0 w-56 overflow-hidden rounded-2xl border border-michi-border bg-white shadow-michi sm:left-auto sm:right-0">
            <p className="border-b border-michi-border px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-michi-subtle">
              {t("label")}
            </p>
            <ul className="p-1">
              {items.map((item) => (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "block rounded-xl px-3 py-2.5 text-sm font-semibold text-michi-navy hover:bg-michi-wash",
                      pathname.startsWith(item.href) && "bg-michi-soft",
                    )}
                  >
                    {t(item.key)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex h-12 items-center gap-2 rounded-full border border-michi-border-strong bg-michi-navy px-4 text-sm font-bold text-white shadow-michi"
          aria-expanded={open}
        >
          <Compass className="h-4 w-4" />
          <span className="hidden sm:inline">{t("label")}</span>
        </button>
      </div>
    </div>
  );
}

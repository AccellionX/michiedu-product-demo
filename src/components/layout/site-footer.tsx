import { getTranslations } from "next-intl/server";
import { MichiLogo } from "@/components/brand/logo";

export async function SiteFooter() {
  const t = await getTranslations("common");

  return (
    <footer className="mt-auto border-t border-michi-border bg-michi-surface-muted">
      <div className="michi-container flex flex-col gap-4 py-10 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <MichiLogo />
          <p className="mt-3 max-w-md text-sm leading-relaxed text-michi-muted">
            {t("demoFooter")}
          </p>
        </div>
        <div className="text-sm text-michi-subtle">
          <p>{t("timezoneNote")}</p>
          <p>{t("currencyNote")}</p>
        </div>
      </div>
    </footer>
  );
}

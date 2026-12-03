"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { TutorCard } from "@/components/tutors/tutor-card";
import type { TutorCardData } from "@/lib/tutors/card-data";

type ModeFilter = "all" | "online" | "inPerson";

export function TutorDirectory({ tutors }: { tutors: TutorCardData[] }) {
  const t = useTranslations("tutors");
  const [filter, setFilter] = useState<ModeFilter>("all");

  const filtered = useMemo(() => {
    if (filter === "online") {
      return tutors.filter((x) => x.onlineAvailable);
    }
    if (filter === "inPerson") {
      return tutors.filter((x) => x.inPersonAvailable);
    }
    return tutors;
  }, [filter, tutors]);

  const tabs: { key: ModeFilter; label: string }[] = [
    { key: "all", label: t("filterAll") },
    { key: "online", label: t("filterOnline") },
    { key: "inPerson", label: t("filterInPerson") },
  ];

  return (
    <div className="space-y-8">
      <div
        className="flex flex-wrap gap-2"
        role="tablist"
        aria-label={t("title")}
      >
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={filter === tab.key}
            onClick={() => setFilter(tab.key)}
            className={cn(
              "rounded-full border px-5 py-2.5 text-sm font-bold transition",
              filter === tab.key
                ? "border-michi-accent bg-michi-accent text-white shadow-cta"
                : "border-michi-border-strong bg-white text-michi-muted hover:border-michi-accent/50 hover:text-michi-navy",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((tutor) => (
          <TutorCard key={tutor.id} tutor={tutor} />
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="rounded-2xl border border-dashed border-michi-border-strong bg-michi-wash px-6 py-12 text-center text-michi-muted">
          {t("subtitle")}
        </p>
      )}
    </div>
  );
}
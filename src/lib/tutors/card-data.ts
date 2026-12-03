import type { Tutor } from "@prisma/client";
import { parseJsonArray } from "@/lib/utils";
import type { AppLocale } from "@/i18n/routing";

export type TutorCardData = {
  id: string;
  slug: string;
  displayName: string;
  portraitUrl: string;
  university?: string;
  ibScore?: string | null;
  subjects: string[];
  languages: string[];
  hourlyRateJpy: number;
  rating: number;
  reviewCount: number;
  onlineAvailable: boolean;
  inPersonAvailable: boolean;
};

export function tutorDisplayName(
  tutor: Pick<Tutor, "name" | "nameJa" | "nameZh">,
  locale: AppLocale,
) {
  if (locale === "ja" && tutor.nameJa) return tutor.nameJa;
  if (locale === "zh" && tutor.nameZh) return tutor.nameZh;
  return tutor.name;
}

export function toTutorCardData(tutor: Tutor, locale: AppLocale): TutorCardData {
  return {
    id: tutor.id,
    slug: tutor.slug,
    displayName: tutorDisplayName(tutor, locale),
    portraitUrl: tutor.portraitUrl,
    university: tutor.university,
    ibScore: tutor.ibScore,
    subjects: parseJsonArray(tutor.subjects),
    languages: parseJsonArray(tutor.languages),
    hourlyRateJpy: tutor.hourlyRateJpy,
    rating: tutor.rating,
    reviewCount: tutor.reviewCount,
    onlineAvailable: tutor.onlineAvailable,
    inPersonAvailable: tutor.inPersonAvailable,
  };
}

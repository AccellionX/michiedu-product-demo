"use client";

import Image from "next/image";
import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn, formatJpy } from "@/lib/utils";
import type { TutorCardData } from "@/lib/tutors/card-data";

export function TutorCard({
  tutor,
  className,
  priority = false,
}: {
  tutor: TutorCardData;
  className?: string;
  priority?: boolean;
}) {
  const t = useTranslations("tutors");
  const tc = useTranslations("common");

  return (
    <article
      className={cn(
        "group flex flex-col overflow-hidden rounded-2xl border border-michi-border bg-white transition hover:border-michi-accent/40",
        className,
      )}
    >
      <Link href={`/tutors/${tutor.slug}`} className="relative block aspect-[4/5] overflow-hidden">
        <Image
          src={tutor.portraitUrl}
          alt={tutor.displayName}
          fill
          className="object-cover transition duration-500 group-hover:scale-[1.03]"
          sizes="(max-width: 768px) 100vw, 320px"
          priority={priority}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-michi-navy/75 via-transparent to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-4">
          <h3 className="font-display text-xl font-bold text-white">{tutor.displayName}</h3>
          <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-white/90">
            <Star className="h-4 w-4 fill-michi-gold text-michi-gold" aria-hidden />
            <span>
              {tutor.rating.toFixed(2)}
              <span className="text-white/70"> ({tutor.reviewCount})</span>
            </span>
          </div>
        </div>
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex flex-wrap gap-2">
          {tutor.onlineAvailable && <Badge tone="mint">{tc("online")}</Badge>}
          {tutor.inPersonAvailable && <Badge tone="warm">{tc("inPerson")}</Badge>}
        </div>

        {tutor.university && (
          <p className="text-sm font-semibold text-michi-navy">{tutor.university}</p>
        )}

        <p className="line-clamp-2 text-sm text-michi-muted">
          {tutor.subjects.slice(0, 3).join(" · ")}
        </p>

        <p className="text-sm font-bold text-michi-navy">
          {t("fromPrice")}{" "}
          <span className="text-michi-accent">{formatJpy(tutor.hourlyRateJpy)}</span>{" "}
          <span className="font-semibold text-michi-muted">{t("perHour")}</span>
        </p>

        <Button asChild variant="outline" className="mt-auto w-full">
          <Link href={`/tutors/${tutor.slug}`}>{tc("viewProfile")}</Link>
        </Button>
      </div>
    </article>
  );
}

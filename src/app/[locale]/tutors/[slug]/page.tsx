import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Star, GraduationCap, Languages, BookMarked } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AvailabilityCalendar,
  type AvailabilityRow,
} from "@/components/tutors/availability-calendar";
import { TutorCard } from "@/components/tutors/tutor-card";
import { toTutorCardData, tutorDisplayName } from "@/lib/tutors/card-data";
import { prisma } from "@/lib/db";
import { DEMO_TUTOR_SLUGS } from "@/lib/demo-slugs";
import { formatJpy, parseJsonArray } from "@/lib/utils";
import type { AppLocale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ locale: string; slug: string }>;
};

export function generateStaticParams() {
  const locales = ["en", "ja", "zh"] as const;
  return locales.flatMap((locale) =>
    DEMO_TUTOR_SLUGS.map((slug) => ({ locale, slug })),
  );
}

export default async function TutorProfilePage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const appLocale = locale as AppLocale;
  const t = await getTranslations("tutorProfile");
  const tt = await getTranslations("tutors");
  const tc = await getTranslations("common");

  const tutor = await prisma.tutor.findUnique({
    where: { slug },
    include: {
      availability: true,
      testimonials: { orderBy: { createdAt: "desc" }, take: 3 },
    },
  });

  if (!tutor) {
    notFound();
  }

  const related = await prisma.tutor.findMany({
    where: { slug: { not: slug } },
    orderBy: [{ featured: "desc" }, { rating: "desc" }],
    take: 3,
  });

  const bio =
    appLocale === "ja"
      ? tutor.bioJa
      : appLocale === "zh"
        ? tutor.bioZh
        : tutor.bioEn;
  const approach =
    appLocale === "ja"
      ? tutor.approachJa
      : appLocale === "zh"
        ? tutor.approachZh
        : tutor.approachEn;

  const subjects = parseJsonArray(tutor.subjects);
  const languages = parseJsonArray(tutor.languages);
  const durations = parseJsonArray<number>(tutor.lessonDurations);
  const displayName = tutorDisplayName(tutor, appLocale);

  const availabilityRows: AvailabilityRow[] = tutor.availability.map((row) => ({
    dayOfWeek: row.dayOfWeek,
    startTime: row.startTime,
    endTime: row.endTime,
    mode: row.mode,
  }));

  const testimonials =
    tutor.testimonials.length > 0
      ? tutor.testimonials.map((item) => ({
          id: item.id,
          parentName: item.parentName,
          content:
            appLocale === "ja"
              ? item.contentJa
              : appLocale === "zh"
                ? item.contentZh
                : item.contentEn,
          rating: item.rating,
          isSample: item.isSample,
        }))
      : [
          {
            id: "sample",
            parentName: tc("sampleLabel"),
            content: t("sampleTestimonial"),
            rating: 5,
            isSample: true,
          },
        ];

  const quals = [
    tutor.degree
      ? `${tutor.university} — ${tutor.degree}`
      : tutor.university,
    tutor.ibScore ? `IB ${tutor.ibScore}` : null,
    tutor.satScore ? `SAT ${tutor.satScore}` : null,
  ].filter(Boolean) as string[];

  return (
    <>
      <section className="starfield border-b border-michi-border">
        <div className="michi-container py-10 md:py-14">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,340px)_1fr] lg:items-start">
            <div className="animate-fade-up relative mx-auto w-full max-w-sm lg:mx-0">
              <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-michi-border bg-white shadow-michi">
                <Image
                  src={tutor.portraitUrl}
                  alt={displayName}
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 80vw, 340px"
                  priority
                />
              </div>
              <div className="mt-4 flex flex-wrap justify-center gap-2 lg:justify-start">
                {tutor.onlineAvailable && (
                  <Badge tone="mint">{t("modeOnline")}</Badge>
                )}
                {tutor.inPersonAvailable && (
                  <Badge tone="warm">
                    {tutor.inPersonArea
                      ? `${t("modeInPerson")} · ${tutor.inPersonArea}`
                      : t("modeInPerson")}
                  </Badge>
                )}
              </div>
            </div>

            <div className="animate-fade-up-delay min-w-0">
              <h1 className="font-display text-4xl font-bold text-michi-navy md:text-5xl">
                {displayName}
              </h1>
              <TutorRating
                rating={tutor.rating}
                reviewCount={tutor.reviewCount}
                label={tt("rating")}
              />
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <InfoPanel icon={GraduationCap} title={t("university")} lines={quals} />
                <InfoPanel
                  icon={Languages}
                  title={t("languagesSpoken")}
                  lines={[languages.join(", ")]}
                />
                <InfoPanel
                  icon={BookMarked}
                  title={t("ibSubjects")}
                  lines={[subjects.join(" · ")]}
                />
                <div className="rounded-2xl border border-michi-border bg-white p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-michi-subtle">
                    {t("pricing")}
                  </p>
                  <p className="mt-2 font-display text-2xl font-bold text-michi-accent">
                    {formatJpy(tutor.hourlyRateJpy)}
                    <span className="text-base font-semibold text-michi-muted">
                      {" "}
                      / {tt("perHour")}
                    </span>
                  </p>
                  {durations.length > 0 && (
                    <p className="mt-2 text-sm text-michi-muted">
                      {t("duration")}: {durations.map((d) => `${d} min`).join(", ")}
                    </p>
                  )}
                </div>
              </div>
              <div className="mt-8 hidden md:block">
                <Button asChild size="lg">
                  <Link href={`/book/${tutor.id}/type`}>{tc("book")}</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="michi-container grid gap-12 py-12 pb-28 md:pb-12 lg:grid-cols-[1fr_minmax(0,380px)] lg:items-start">
        <ProfileMainContent
          bio={bio}
          approach={approach}
          testimonials={testimonials}
          related={related}
          locale={appLocale}
          labels={{
            about: t("about"),
            approach: t("approach"),
            qualifications: t("qualifications"),
            testimonials: t("testimonials"),
            related: t("related"),
            sampleLabel: tc("sampleLabel"),
          }}
          quals={quals}
        />

        <aside id="availability" className="lg:sticky lg:top-24">
          <h2 className="mb-4 font-display text-2xl font-bold text-michi-navy">
            {t("availability")}
          </h2>
          <AvailabilityCalendar
            tutorId={tutor.id}
            onlineAvailable={tutor.onlineAvailable}
            inPersonAvailable={tutor.inPersonAvailable}
            slots={availabilityRows}
          />
        </aside>
      </div>

      <StickyMobileCta bookLabel={t("bookSticky")} tutorId={tutor.id} />
    </>
  );
}

function TutorRating({
  rating,
  reviewCount,
  label,
}: {
  rating: number;
  reviewCount: number;
  label: string;
}) {
  return (
    <div className="mt-3 flex items-center gap-2 text-michi-muted">
      <Star className="h-5 w-5 fill-michi-gold text-michi-gold" aria-hidden />
      <span className="font-bold text-michi-navy">{rating.toFixed(2)}</span>
      <span className="text-sm">
        ({reviewCount}) · {label}
      </span>
    </div>
  );
}

function InfoPanel({
  icon: Icon,
  title,
  lines,
}: {
  icon: typeof GraduationCap;
  title: string;
  lines: string[];
}) {
  return (
    <div className="rounded-2xl border border-michi-border bg-white p-5">
      <PanelIconTitle Icon={Icon} title={title} />
      <ul className="mt-2 space-y-1 text-sm text-michi-muted">
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}

function PanelIconTitle({
  Icon,
  title,
}: {
  Icon: typeof GraduationCap;
  title: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <Icon className="h-4 w-4 text-michi-accent" aria-hidden />
      <p className="text-xs font-bold uppercase tracking-wider text-michi-subtle">
        {title}
      </p>
    </div>
  );
}

function ProfileMainContent({
  bio,
  approach,
  testimonials,
  related,
  locale,
  labels,
  quals,
}: {
  bio: string;
  approach: string;
  testimonials: {
    id: string;
    parentName: string;
    content: string;
    rating: number;
    isSample: boolean;
  }[];
  related: Awaited<ReturnType<typeof prisma.tutor.findMany>>;
  locale: AppLocale;
  labels: {
    about: string;
    approach: string;
    qualifications: string;
    testimonials: string;
    related: string;
    sampleLabel: string;
  };
  quals: string[];
}) {
  return (
    <div className="space-y-12">
      <section>
        <h2 className="font-display text-2xl font-bold text-michi-navy">{labels.about}</h2>
        <p className="mt-4 leading-relaxed text-michi-muted">{bio}</p>
      </section>

      <section>
        <h2 className="font-display text-2xl font-bold text-michi-navy">
          {labels.approach}
        </h2>
        <p className="mt-4 leading-relaxed text-michi-muted">{approach}</p>
      </section>

      <section>
        <h2 className="font-display text-2xl font-bold text-michi-navy">
          {labels.qualifications}
        </h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-michi-muted">
          {quals.map((q) => (
            <li key={q}>{q}</li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="font-display text-2xl font-bold text-michi-navy">
          {labels.testimonials}
        </h2>
        <ul className="mt-6 space-y-4">
          {testimonials.map((item) => (
            <li
              key={item.id}
              className="rounded-2xl border border-michi-border bg-michi-wash p-6"
            >
              <ButtonStars rating={item.rating} />
              <p className="mt-3 text-michi-navy">{item.content}</p>
              <p className="mt-3 text-sm font-bold text-michi-muted">
                {item.parentName}
                {item.isSample && (
                  <span className="ml-2 font-semibold text-michi-subtle">
                    · {labels.sampleLabel}
                  </span>
                )}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {related.length > 0 && (
        <section>
          <h2 className="font-display text-2xl font-bold text-michi-navy">
            {labels.related}
          </h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            {related.map((tutor) => (
              <TutorCard key={tutor.id} tutor={toTutorCardData(tutor, locale)} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function ButtonStars({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5" aria-label={`${rating} stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          className={`h-4 w-4 ${i < rating ? "fill-michi-gold text-michi-gold" : "text-michi-border"}`}
          aria-hidden
        />
      ))}
    </div>
  );
}

function StickyMobileCta({
  bookLabel,
  tutorId,
}: {
  bookLabel: string;
  tutorId: string;
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-michi-border bg-white/95 p-4 shadow-michi backdrop-blur-md md:hidden">
      <Button asChild className="w-full" size="lg">
        <Link href={`/book/${tutorId}/type`}>{bookLabel}</Link>
      </Button>
    </div>
  );
}
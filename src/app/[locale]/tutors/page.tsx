import { getTranslations, setRequestLocale } from "next-intl/server";
import { TutorDirectory } from "@/components/tutors/tutor-directory";
import { toTutorCardData } from "@/lib/tutors/card-data";
import { prisma } from "@/lib/db";
import type { AppLocale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function TutorsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("tutors");
  const tc = await getTranslations("common");
  const appLocale = locale as AppLocale;

  const tutors = await prisma.tutor.findMany({
    orderBy: [{ featured: "desc" }, { rating: "desc" }],
  });

  return (
    <div className="bg-michi-app min-h-full">
      <TutorsPageHeader title={t("title")} subtitle={t("subtitle")} note={tc("currencyNote")} />
      <TutorsPageMain items={tutors.map((tutor) => toTutorCardData(tutor, appLocale))} />
    </div>
  );
}

function TutorsPageHeader({
  title,
  subtitle,
  note,
}: {
  title: string;
  subtitle: string;
  note: string;
}) {
  return (
    <header className="starfield border-b border-michi-border">
      <div className="michi-container py-12 md:py-16">
        <h1 className="animate-fade-up font-display text-4xl font-bold text-michi-navy md:text-5xl">
          {title}
        </h1>
        <p className="animate-fade-up-delay mt-3 max-w-2xl text-lg text-michi-muted">
          {subtitle}
        </p>
        <p className="animate-fade-up-delay-2 mt-2 text-sm font-semibold text-michi-subtle">
          {note}
        </p>
      </div>
    </header>
  );
}

function TutorsPageMain({ items }: { items: ReturnType<typeof toTutorCardData>[] }) {
  return <TutorsDirectorySection items={items} />;
}

function TutorsDirectorySection({
  items,
}: {
  items: ReturnType<typeof toTutorCardData>[];
}) {
  return (
    <div className="michi-container py-12 md:py-16">
      <TutorDirectory tutors={items} />
    </div>
  );
}
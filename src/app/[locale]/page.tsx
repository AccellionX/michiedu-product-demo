import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, BookOpen, Calendar, Sparkles, Users } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TutorCard } from "@/components/tutors/tutor-card";
import { toTutorCardData } from "@/lib/tutors/card-data";
import { prisma } from "@/lib/db";
import type { AppLocale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const tc = await getTranslations("common");
  const appLocale = locale as AppLocale;

  const featuredTutors = await prisma.tutor.findMany({
    where: { featured: true },
    orderBy: { rating: "desc" },
    take: 3,
  });

  const trust = [
    { value: t("trust1Value"), label: t("trust1Label") },
    { value: t("trust2Value"), label: t("trust2Label") },
    { value: t("trust3Value"), label: t("trust3Label") },
  ];

  const pillars = [
    { title: t("pillar1Title"), body: t("pillar1Body") },
    { title: t("pillar2Title"), body: t("pillar2Body") },
    { title: t("pillar3Title"), body: t("pillar3Body") },
  ];

  const steps = [
    { title: t("step1Title"), body: t("step1Body"), icon: Users },
    { title: t("step2Title"), body: t("step2Body"), icon: BookOpen },
    { title: t("step3Title"), body: t("step3Body"), icon: Calendar },
    { title: t("step4Title"), body: t("step4Body"), icon: Sparkles },
  ];

  return (
    <>
      <section className="starfield border-b border-michi-border">
        <div className="michi-container py-16 md:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <Badge tone="gold" className="animate-fade-up mb-6">
              {tc("demoBadge")}
            </Badge>
            <h1 className="animate-fade-up font-display text-4xl font-bold leading-tight text-michi-navy md:text-5xl lg:text-6xl">
              {t("heroTitle")}{" "}
              <span className="hero-underline text-michi-accent">
                {t("heroHighlight")}
              </span>
            </h1>
            <p className="animate-fade-up-delay mx-auto mt-6 max-w-2xl text-lg text-michi-muted text-balance">
              {t("heroSubtitle")}
            </p>
            <div className="animate-fade-up-delay-2 mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Button asChild size="lg">
                <Link href="/tutors">
                  {t("ctaBook")}
                  <ArrowRight className="h-5 w-5" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="#how-it-works">{t("ctaHow")}</Link>
              </Button>
            </div>
          </div>

          <dl className="animate-fade-up-delay-2 mt-16 grid gap-6 sm:grid-cols-3">
            {trust.map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-michi-border bg-white/80 p-6 text-center shadow-michi backdrop-blur-sm"
              >
                <dt className="font-display text-3xl font-bold text-michi-accent">
                  {item.value}
                </dt>
                <dd className="mt-2 text-sm font-semibold text-michi-muted">
                  {item.label}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="bg-white py-16 md:py-20">
        <div className="michi-container grid gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="font-display text-3xl font-bold text-michi-navy md:text-4xl text-balance">
              {t("beliefTitle")}
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-michi-muted">
              {t("beliefBody")}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-1">
            {pillars.map((pillar) => (
              <div
                key={pillar.title}
                className="rounded-2xl border border-michi-border bg-michi-wash p-6"
              >
                <h3 className="font-display text-lg font-bold text-michi-navy">
                  {pillar.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-michi-muted">
                  {pillar.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="how-it-works"
        className="border-y border-michi-border bg-michi-surface-muted py-16 md:py-20"
      >
        <div className="michi-container">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold text-michi-navy md:text-4xl">
              {t("howTitle")}
            </h2>
            <p className="mt-3 text-michi-muted">{t("howSubtitle")}</p>
          </div>
          <ol className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <li
                key={step.title}
                className="relative rounded-2xl border border-michi-border bg-white p-6 shadow-michi"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-michi-navy text-sm font-bold text-white">
                  {index + 1}
                </span>
                <step.icon className="mt-4 h-6 w-6 text-michi-accent" aria-hidden />
                <h3 className="mt-3 font-display text-lg font-bold text-michi-navy">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm text-michi-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="py-16 md:py-20">
        <div className="michi-container">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="font-display text-3xl font-bold text-michi-navy md:text-4xl">
                {t("tutorsTitle")}
              </h2>
              <p className="mt-2 max-w-xl text-michi-muted">{t("tutorsSubtitle")}</p>
            </div>
            <Button asChild variant="secondary" className="shrink-0">
              <Link href="/tutors">
                {tc("learnMore")}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredTutors.map((tutor, i) => (
              <TutorCard
                key={tutor.id}
                tutor={toTutorCardData(tutor, appLocale)}
                priority={i === 0}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="bg-michi-navy py-16 md:py-20">
        <div className="michi-container flex flex-col items-center text-center">
          <h2 className="max-w-xl font-display text-3xl font-bold text-white md:text-4xl text-balance">
            {t("ctaTitle")}
          </h2>
          <p className="mt-4 max-w-lg text-michi-accent-muted">{t("ctaBody")}</p>
          <Button asChild size="lg" className="mt-8 bg-white text-michi-navy hover:bg-michi-wash">
            <Link href="/signup">{t("ctaButton")}</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
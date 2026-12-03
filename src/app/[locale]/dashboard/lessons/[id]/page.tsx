import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { LessonStatus } from "@prisma/client";
import { Link } from "@/i18n/navigation";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { LessonActions } from "@/components/dashboard/lesson-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DEMO_PARENT_ID } from "@/lib/demo";
import { prisma } from "@/lib/db";
import { formatJst } from "@/lib/time";
import { formatJpy } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function LessonDetailPage({
  params,
}: {
  params: Promise<{ id: string; locale: string }>;
}) {
  const { id } = await params;
  const t = await getTranslations("lessonDetail");
  const tc = await getTranslations("common");

  const lesson = await prisma.lesson.findFirst({
    where: { id, parentId: DEMO_PARENT_ID },
    include: { tutor: true, student: true },
  });
  if (!lesson) notFound();

  const canModify =
    lesson.status === LessonStatus.CONFIRMED ||
    lesson.status === LessonStatus.PENDING;

  return (
    <section className="bg-michi-app/40 py-8 sm:py-12">
      <div className="michi-container mx-auto max-w-2xl space-y-8">
        <header>
          <Badge tone="gold">{tc("demoBadge")}</Badge>
          <h1 className="font-display mt-3 text-3xl font-bold text-michi-navy">
            {t("title")}
          </h1>
        </header>
        <DashboardNav />

        <div className="rounded-2xl border border-michi-border bg-white p-5 shadow-michi">
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="font-bold text-michi-subtle">Tutor</dt>
              <dd className="font-semibold text-michi-navy">
                {lesson.tutor.name}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-bold text-michi-subtle">Student</dt>
              <dd className="font-semibold text-michi-navy">
                {lesson.student.name}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-bold text-michi-subtle">When</dt>
              <dd className="font-semibold text-michi-navy">
                {formatJst(lesson.startsAt, "EEE, MMM d yyyy · HH:mm")} JST
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-bold text-michi-subtle">Format</dt>
              <dd className="font-semibold text-michi-navy">
                {lesson.mode === "ONLINE" ? tc("online") : tc("inPerson")}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-bold text-michi-subtle">Price</dt>
              <dd className="font-semibold text-michi-navy">
                {formatJpy(lesson.priceJpy)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-bold text-michi-subtle">Status</dt>
              <dd>
                <Badge tone="default">{lesson.status}</Badge>
              </dd>
            </div>
            {lesson.locationNote && (
              <div className="flex justify-between gap-4">
                <dt className="font-bold text-michi-subtle">Note</dt>
                <dd className="font-semibold text-michi-navy">
                  {lesson.locationNote}
                </dd>
              </div>
            )}
          </dl>

          {lesson.mode === "ONLINE" && canModify && (
            <Button asChild variant="secondary" className="mt-5 w-full">
              <a href="#">{t("joinOnline")}</a>
            </Button>
          )}
        </div>

        {lesson.summaryEn && (
          <div className="rounded-2xl border border-michi-border bg-white p-5 shadow-michi">
            <h2 className="font-display text-lg font-bold text-michi-navy">
              {t("summary")}
            </h2>
            <p className="mt-2 text-sm text-michi-muted">{lesson.summaryEn}</p>
            {lesson.homeworkEn && (
              <>
                <h3 className="mt-4 text-sm font-bold text-michi-navy">
                  {t("homework")}
                </h3>
                <p className="mt-1 text-sm text-michi-muted">
                  {lesson.homeworkEn}
                </p>
              </>
            )}
            {lesson.nextStepEn && (
              <>
                <h3 className="mt-4 text-sm font-bold text-michi-navy">
                  {t("nextStep")}
                </h3>
                <p className="mt-1 text-sm text-michi-muted">
                  {lesson.nextStepEn}
                </p>
              </>
            )}
          </div>
        )}

        <LessonActions
          lessonId={lesson.id}
          currentStartsAt={lesson.startsAt.toISOString()}
          durationMinutes={lesson.durationMinutes}
          canModify={canModify}
        />

        <Button asChild variant="ghost">
          <Link href="/dashboard/lessons">{tc("back")}</Link>
        </Button>
      </div>
    </section>
  );
}
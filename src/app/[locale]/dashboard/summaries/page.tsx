import { getTranslations } from "next-intl/server";
import { LessonStatus } from "@prisma/client";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { Badge } from "@/components/ui/badge";
import { DEMO_PARENT_ID } from "@/lib/demo";
import { prisma } from "@/lib/db";
import { formatJst } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function SummariesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations("summaries");
  const tc = await getTranslations("common");

  const lessons = await prisma.lesson.findMany({
    where: {
      parentId: DEMO_PARENT_ID,
      status: LessonStatus.COMPLETED,
    },
    include: { tutor: true, student: true },
    orderBy: { startsAt: "desc" },
  });

  function summaryText(lesson: (typeof lessons)[number]) {
    if (locale === "ja" && lesson.summaryJa) return lesson.summaryJa;
    if (locale === "zh" && lesson.summaryZh) return lesson.summaryZh;
    return lesson.summaryEn ?? "";
  }

  return (
    <section className="bg-michi-app/40 py-8 sm:py-12">
      <div className="michi-container space-y-8">
        <header>
          <Badge tone="gold">{tc("demoBadge")}</Badge>
          <h1 className="font-display mt-3 text-3xl font-bold text-michi-navy">
            {t("title")}
          </h1>
          <p className="mt-2 text-michi-muted">{t("subtitle")}</p>
        </header>
        <DashboardNav />

        <ul className="space-y-4">
          {lessons.map((lesson) => (
            <li
              key={lesson.id}
              className="rounded-2xl border border-michi-border bg-white p-5 shadow-michi"
            >
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <p className="font-bold text-michi-navy">
                  {lesson.student.name} · {lesson.tutor.name}
                </p>
                <p className="text-sm text-michi-muted">
                  {formatJst(lesson.startsAt, "MMM d, yyyy")}
                </p>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-michi-muted">
                {summaryText(lesson)}
              </p>
              {lesson.homeworkEn && (
                <p className="mt-3 text-xs font-semibold text-michi-accent-strong">
                  HW: {lesson.homeworkEn}
                </p>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
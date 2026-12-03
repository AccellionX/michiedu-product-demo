import { getTranslations } from "next-intl/server";
import { LessonStatus } from "@prisma/client";
import { Link } from "@/i18n/navigation";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { Badge } from "@/components/ui/badge";
import { DEMO_PARENT_ID } from "@/lib/demo";
import { prisma } from "@/lib/db";
import { formatJst } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function LessonsPage() {
  const t = await getTranslations("lessons");
  const tc = await getTranslations("common");

  const lessons = await prisma.lesson.findMany({
    where: {
      parentId: DEMO_PARENT_ID,
      status: { in: [LessonStatus.CONFIRMED, LessonStatus.PENDING] },
      startsAt: { gte: new Date() },
    },
    include: { tutor: true, student: true },
    orderBy: { startsAt: "asc" },
  });

  return (
    <section className="bg-michi-app/40 py-8 sm:py-12">
      <div className="michi-container space-y-8">
        <header>
          <Badge tone="gold">{tc("demoBadge")}</Badge>
          <h1 className="font-display mt-3 text-3xl font-bold text-michi-navy">
            {t("title")}
          </h1>
        </header>
        <DashboardNav />

        {lessons.length === 0 ? (
          <p className="rounded-2xl border border-michi-border bg-white p-6 text-michi-muted shadow-michi">
            {t("empty")}
          </p>
        ) : (
          <ul className="space-y-3">
            {lessons.map((lesson) => (
              <li key={lesson.id}>
                <Link
                  href={`/dashboard/lessons/${lesson.id}`}
                  className="block rounded-2xl border border-michi-border bg-white p-5 shadow-michi transition hover:border-michi-accent"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-bold text-michi-navy">
                        {lesson.tutor.name}
                      </p>
                      <p className="text-sm text-michi-muted">
                        {lesson.student.name} ·{" "}
                        {lesson.mode === "ONLINE" ? tc("online") : tc("inPerson")}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-michi-navy">
                        {formatJst(lesson.startsAt, "EEE, MMM d · HH:mm")} JST
                      </p>
                      <Badge tone="default">{lesson.status}</Badge>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
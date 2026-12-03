import { getTranslations } from "next-intl/server";
import { LessonStatus } from "@prisma/client";
import { Link } from "@/i18n/navigation";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DEMO_PARENT_ID } from "@/lib/demo";
import { prisma } from "@/lib/db";
import { formatJst } from "@/lib/time";
import { formatJpy, parseJsonArray } from "@/lib/utils";
import { Calendar, CreditCard, Users } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const t = await getTranslations("dashboard");
  const tl = await getTranslations("lessons");
  const tc = await getTranslations("common");

  const parent = await prisma.parent.findUnique({
    where: { id: DEMO_PARENT_ID },
    include: {
      students: true,
      lessons: {
        where: {
          status: { in: [LessonStatus.CONFIRMED, LessonStatus.PENDING] },
          startsAt: { gte: new Date() },
        },
        include: { tutor: true, student: true },
        orderBy: { startsAt: "asc" },
        take: 5,
      },
      subscriptions: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });

  if (!parent) {
    return (
      <section className="michi-container py-14">
        <p className="text-michi-muted">Demo parent not found. Run db seed.</p>
      </section>
    );
  }

  const subscription = parent.subscriptions[0];

  return (
    <section className="bg-michi-app/40 py-8 sm:py-12">
      <div className="michi-container space-y-8">
        <header>
          <Badge tone="gold">{tc("demoBadge")}</Badge>
          <h1 className="font-display mt-3 text-3xl font-bold text-michi-navy">
            {t("title")}
          </h1>
          <p className="mt-1 text-michi-muted">
            {t("welcome")}, {parent.name}
          </p>
          <p className="mt-3 rounded-xl bg-michi-warm px-4 py-2 text-sm text-michi-navy">
            {t("simulationBanner")}
          </p>
        </header>

        <DashboardNav />

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4 rounded-2xl border border-michi-border bg-white p-5 shadow-michi">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display flex items-center gap-2 text-lg font-bold text-michi-navy">
                <Calendar className="h-5 w-5 text-michi-accent" />
                {t("upcoming")}
              </h2>
              <Link
                href="/dashboard/lessons"
                className="text-sm font-bold text-michi-accent"
              >
                {tl("title")}
              </Link>
            </div>
            {parent.lessons.length === 0 ? (
              <p className="text-sm text-michi-muted">{tl("empty")}</p>
            ) : (
              <ul className="divide-y divide-michi-border">
                {parent.lessons.map((lesson) => (
                  <li key={lesson.id} className="py-3">
                    <Link
                      href={`/dashboard/lessons/${lesson.id}`}
                      className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <span className="font-semibold text-michi-navy">
                        {lesson.student.name} · {lesson.tutor.name}
                      </span>
                      <span className="text-sm text-michi-muted">
                        {formatJst(lesson.startsAt, "MMM d, HH:mm")} JST
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Button asChild variant="secondary" className="w-full sm:w-auto">
              <Link href="/book/jack-po/type">{t("quickBook")}</Link>
            </Button>
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-michi-border bg-white p-5 shadow-michi">
              <h2 className="font-display flex items-center gap-2 text-lg font-bold text-michi-navy">
                <Users className="h-5 w-5 text-michi-accent" />
                {t("students")}
              </h2>
              <ul className="mt-3 space-y-2">
                {parent.students.map((s) => (
                  <li key={s.id} className="text-sm">
                    <p className="font-bold text-michi-navy">{s.name}</p>
                    <p className="text-michi-muted">{s.grade}</p>
                    <p className="text-xs text-michi-subtle">
                      {parseJsonArray(s.subjects).join(" · ")}
                    </p>
                  </li>
                ))}
              </ul>
              <Button asChild variant="outline" size="sm" className="mt-4 w-full">
                <Link href="/onboarding/student">{tc("continue")}</Link>
              </Button>
            </div>

            <div className="rounded-2xl border border-michi-border bg-white p-5 shadow-michi">
              <h2 className="font-display flex items-center gap-2 text-lg font-bold text-michi-navy">
                <CreditCard className="h-5 w-5 text-michi-accent" />
                {t("billingStatus")}
              </h2>
              {subscription ? (
                <div className="mt-3 space-y-1 text-sm">
                  <p className="font-bold text-michi-navy">
                    {subscription.planName}
                  </p>
                  <Badge tone="mint">{subscription.status}</Badge>
                  <p className="text-michi-muted">
                    {formatJpy(subscription.amountJpy)} / mo
                  </p>
                </div>
              ) : (
                <p className="mt-2 text-sm text-michi-muted">No subscription</p>
              )}
              <Button asChild variant="link" className="mt-2 px-0">
                <Link href="/dashboard/billing">{tc("learnMore")}</Link>
              </Button>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
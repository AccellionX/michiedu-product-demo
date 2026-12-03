import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getTutorBySlugOrId } from "@/lib/tutors";
import { Monitor, MapPin } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function BookTypePage({
  params,
}: {
  params: Promise<{ tutorId: string; locale: string }>;
}) {
  const { tutorId } = await params;
  const tutor = await getTutorBySlugOrId(tutorId);
  if (!tutor) notFound();

  const t = await getTranslations("booking");
  const tc = await getTranslations("common");

  return (
    <section className="michi-container py-10 sm:py-14">
      <div className="mx-auto max-w-xl">
        <Badge tone="gold">{tc("demoBadge")}</Badge>
        <h1 className="font-display mt-4 text-3xl font-bold text-michi-navy">
          {t("selectTypeTitle")}
        </h1>
        <p className="mt-2 text-michi-muted">{t("selectTypeSubtitle")}</p>
        <p className="mt-1 text-sm font-semibold text-michi-accent-strong">
          {tutor.name}
        </p>

        <div className="mt-8 grid gap-4">
          {tutor.onlineAvailable && (
            <article className="rounded-2xl border border-michi-border bg-white p-5 shadow-michi">
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-michi-soft text-michi-accent">
                  <Monitor className="h-6 w-6" />
                </span>
                <div className="flex-1">
                  <h2 className="font-display text-lg font-bold text-michi-navy">
                    {tc("online")}
                  </h2>
                  <p className="mt-1 text-sm text-michi-muted">
                    Zoom / Google Meet — link shared before each session.
                  </p>
                  <Button asChild className="mt-4">
                    <Link
                      href={{
                        pathname: `/book/${tutor.slug}/availability`,
                        query: { mode: "ONLINE" },
                      }}
                    >
                      {tc("continue")}
                    </Link>
                  </Button>
                </div>
              </div>
            </article>
          )}

          {tutor.inPersonAvailable && (
            <article className="rounded-2xl border border-michi-border bg-white p-5 shadow-michi">
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-michi-warm text-michi-navy">
                  <MapPin className="h-6 w-6" />
                </span>
                <div className="flex-1">
                  <h2 className="font-display text-lg font-bold text-michi-navy">
                    {tc("inPerson")}
                  </h2>
                  <p className="mt-1 text-sm text-michi-muted">
                    {tutor.inPersonArea ?? "Central Tokyo"}
                  </p>
                  <Button asChild className="mt-4">
                    <Link
                      href={{
                        pathname: `/book/${tutor.slug}/availability`,
                        query: { mode: "IN_PERSON" },
                      }}
                    >
                      {tc("continue")}
                    </Link>
                  </Button>
                </div>
              </div>
            </article>
          )}
        </div>

        <Button asChild variant="ghost" className="mt-6">
          <Link href={`/tutors/${tutor.slug}`}>{tc("back")}</Link>
        </Button>
      </div>
    </section>
  );
}
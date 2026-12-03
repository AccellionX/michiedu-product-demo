"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { LessonMode } from "@prisma/client";
import { Link, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DEMO_PARENT_ID } from "@/lib/demo";
import { jstLocalToUtc } from "@/lib/time";
import { formatJpy } from "@/lib/utils";

export function ConfirmBooking({
  tutorId,
  tutorSlug,
  tutorName,
  mode,
  dateYmd,
  timeHm,
  durationMinutes,
  studentId,
  studentName,
  priceJpy,
}: {
  tutorId: string;
  tutorSlug: string;
  tutorName: string;
  mode: LessonMode;
  dateYmd: string;
  timeHm: string;
  durationMinutes: number;
  studentId: string;
  studentName: string;
  priceJpy: number;
}) {
  const t = useTranslations("booking");
  const tc = useTranslations("common");
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleConfirm() {
    setLoading(true);
    setError(null);
    const startsAt = jstLocalToUtc(dateYmd, timeHm);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tutorId,
          parentId: DEMO_PARENT_ID,
          studentId,
          mode,
          startsAtIso: startsAt.toISOString(),
          durationMinutes,
          priceJpy,
        }),
      });
      if (res.status === 409) {
        setError(t("conflictError"));
        return;
      }
      if (!res.ok) {
        setError("Something went wrong. Please try again.");
        return;
      }
      const data = (await res.json()) as { lesson: { id: string } };
      setSuccess(true);
      router.push(`/dashboard/lessons/${data.lesson.id}`);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="rounded-2xl border border-michi-border bg-michi-mint/40 p-6">
        <h2 className="font-display text-xl font-bold text-michi-navy">
          {t("successTitle")}
        </h2>
        <p className="mt-2 text-sm text-michi-muted">{t("successBody")}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Badge tone="gold">{tc("demoBadge")}</Badge>
        <h1 className="font-display mt-3 text-2xl font-bold text-michi-navy sm:text-3xl">
          {t("confirmTitle")}
        </h1>
        <p className="mt-2 text-michi-muted">{t("confirmSubtitle")}</p>
      </div>

      <dl className="divide-y divide-michi-border rounded-2xl border border-michi-border bg-white shadow-michi">
        {[
          { label: t("student"), value: studentName },
          { label: "Tutor", value: tutorName },
          {
            label: t("mode"),
            value: mode === "ONLINE" ? tc("online") : tc("inPerson"),
          },
          { label: t("date"), value: dateYmd },
          { label: t("time"), value: `${timeHm} JST` },
          { label: t("duration"), value: `${durationMinutes} min` },
          { label: t("price"), value: formatJpy(priceJpy) },
        ].map((row) => (
          <div
            key={row.label}
            className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:justify-between"
          >
            <dt className="text-sm font-bold text-michi-subtle">{row.label}</dt>
            <dd className="text-sm font-semibold text-michi-navy">{row.value}</dd>
          </div>
        ))}
      </dl>

      {error && (
        <p className="rounded-xl bg-[var(--michi-danger-soft)] px-4 py-3 text-sm font-semibold text-michi-danger">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
        <Button asChild variant="outline">
          <Link
            href={{
              pathname: `/book/${tutorSlug}/availability` as const,
              query: { mode },
            }}
          >
            {tc("back")}
          </Link>
        </Button>
        <Button onClick={handleConfirm} disabled={loading}>
          {loading ? tc("loading") : t("confirmButton")}
        </Button>
      </div>
    </div>
  );
}
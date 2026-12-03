"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { jstLocalToUtc, formatJst } from "@/lib/time";

export function LessonActions({
  lessonId,
  currentStartsAt,
  durationMinutes,
  canModify,
}: {
  lessonId: string;
  currentStartsAt: string;
  durationMinutes: number;
  canModify: boolean;
}) {
  const t = useTranslations("lessonDetail");
  const tb = useTranslations("booking");
  const tc = useTranslations("common");
  const router = useRouter();

  const [dateYmd, setDateYmd] = useState(
    formatJst(currentStartsAt, "yyyy-MM-dd"),
  );
  const [timeHm, setTimeHm] = useState(formatJst(currentStartsAt, "HH:mm"));
  const [busy, setBusy] = useState<"reschedule" | "cancel" | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!canModify) return null;

  async function reschedule() {
    setBusy("reschedule");
    setError(null);
    const startsAt = jstLocalToUtc(dateYmd, timeHm);
    const res = await fetch("/api/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lessonId,
        newStartsAtIso: startsAt.toISOString(),
        durationMinutes,
      }),
    });
    setBusy(null);
    if (res.status === 409) {
      setError(tb("conflictError"));
      return;
    }
    if (!res.ok) {
      setError("Unable to reschedule.");
      return;
    }
    router.refresh();
  }

  async function cancel() {
    if (!confirm(t("cancel") + "?")) return;
    setBusy("cancel");
    setError(null);
    const res = await fetch("/api/bookings", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lessonId, reason: "parent_requested" }),
    });
    setBusy(null);
    if (!res.ok) {
      setError("Unable to cancel.");
      return;
    }
    router.push("/dashboard/lessons");
    router.refresh();
  }

  return (
    <div className="rounded-2xl border border-michi-border bg-white p-5 shadow-michi">
      <h2 className="font-display text-lg font-bold text-michi-navy">
        {tb("reschedule")}
      </h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="new-date">{tb("date")}</Label>
          <Input
            id="new-date"
            type="date"
            value={dateYmd}
            onChange={(e) => setDateYmd(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="new-time">{tb("time")}</Label>
          <Input
            id="new-time"
            type="time"
            value={timeHm}
            onChange={(e) => setTimeHm(e.target.value)}
          />
        </div>
      </div>

      {error && (
        <p className="mt-3 text-sm font-semibold text-michi-danger">{error}</p>
      )}

      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <Button
          variant="secondary"
          onClick={reschedule}
          disabled={busy !== null}
        >
          {busy === "reschedule" ? tc("loading") : t("reschedule")}
        </Button>
        <Button variant="danger" onClick={cancel} disabled={busy !== null}>
          {busy === "cancel" ? tc("loading") : t("cancel")}
        </Button>
      </div>
    </div>
  );
}
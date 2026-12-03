"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { format, addDays, parseISO } from "date-fns";
import { LessonMode } from "@prisma/client";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { parseJsonArray } from "@/lib/utils";

type AvailabilityRow = {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  mode: LessonMode;
};

type StudentRow = { id: string; name: string };

function timeOptions(
  availability: AvailabilityRow[],
  dayOfWeek: number,
  mode: LessonMode,
): string[] {
  const windows = availability.filter(
    (a) => a.dayOfWeek === dayOfWeek && a.mode === mode,
  );
  const times = new Set<string>();
  for (const w of windows) {
    const [sh, sm] = w.startTime.split(":").map(Number);
    const [eh, em] = w.endTime.split(":").map(Number);
    let cursor = sh * 60 + sm;
    const end = eh * 60 + em;
    while (cursor < end) {
      const h = Math.floor(cursor / 60);
      const m = cursor % 60;
      times.add(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
      cursor += 60;
    }
  }
  return Array.from(times).sort();
}

export function AvailabilityPicker({
  tutorSlug,
  tutorName,
  mode,
  availability,
  durations,
  students,
}: {
  tutorSlug: string;
  tutorName: string;
  mode: LessonMode;
  availability: AvailabilityRow[];
  durations: string;
  students: StudentRow[];
}) {
  const t = useTranslations("booking");
  const tc = useTranslations("common");
  const durationOptions = parseJsonArray<number>(durations);

  const [dateYmd, setDateYmd] = useState(() =>
    format(addDays(new Date(), 3), "yyyy-MM-dd"),
  );
  const dayOfWeek = useMemo(
    () => parseISO(`${dateYmd}T12:00:00`).getDay(),
    [dateYmd],
  );
  const slots = useMemo(
    () => timeOptions(availability, dayOfWeek, mode),
    [availability, dayOfWeek, mode],
  );
  const [timeHm, setTimeHm] = useState(slots[0] ?? "16:00");
  const [duration, setDuration] = useState(durationOptions[0] ?? 60);
  const [studentId, setStudentId] = useState(students[0]?.id ?? "");

  const confirmHref = {
    pathname: `/book/${tutorSlug}/confirm` as const,
    query: {
      mode,
      date: dateYmd,
      time: timeHm,
      duration: String(duration),
      studentId,
    },
  };

  return (
    <div className="space-y-6">
      <PickerHeader tutorName={tutorName} mode={mode} />

      <div className="rounded-2xl border border-michi-border bg-white p-5 shadow-michi">
        <p className="text-xs font-bold uppercase tracking-wider text-michi-subtle">
          {t("selectAvailabilityTitle")}
        </p>
        <p className="mt-1 text-sm text-michi-muted">{tc("timezoneNote")}</p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="date">{t("date")}</Label>
            <Input
              id="date"
              type="date"
              value={dateYmd}
              min={format(new Date(), "yyyy-MM-dd")}
              onChange={(e) => {
                setDateYmd(e.target.value);
                const d = parseISO(`${e.target.value}T12:00:00`).getDay();
                const next = timeOptions(availability, d, mode);
                if (next[0]) setTimeHm(next[0]);
              }}
            />
          </div>
          <div>
            <Label htmlFor="duration">{t("duration")}</Label>
            <select
              id="duration"
              className="flex h-12 w-full rounded-xl border border-michi-border-strong bg-white px-4 text-base text-michi-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-michi-accent"
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
            >
              {durationOptions.map((d) => (
                <option key={d} value={d}>
                  {d} min
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4">
          <Label htmlFor="student">{t("student")}</Label>
          <select
            id="student"
            className="flex h-12 w-full rounded-xl border border-michi-border-strong bg-white px-4 text-base text-michi-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-michi-accent"
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-5">
          <Label>{t("time")}</Label>
          {slots.length === 0 ? (
            <p className="mt-2 text-sm text-michi-muted">
              No slots for this day — try another date.
            </p>
          ) : (
            <div className="mt-2 flex flex-wrap gap-2">
              {slots.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setTimeHm(slot)}
                  className={`rounded-full border px-4 py-2 text-sm font-bold transition ${
                    timeHm === slot
                      ? "border-michi-accent bg-michi-soft text-michi-accent-strong"
                      : "border-michi-border bg-white text-michi-navy hover:bg-michi-wash"
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          )}
        </div>

        {timeHm && slots.length > 0 && (
          <p className="mt-4 text-sm text-michi-muted">
            {dateYmd} · {timeHm} JST
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
        <Button asChild variant="outline">
          <Link
            href={{
              pathname: `/book/${tutorSlug}/type` as const,
            }}
          >
            {tc("back")}
          </Link>
        </Button>
        <Button asChild disabled={!studentId || slots.length === 0}>
          <Link href={confirmHref}>{tc("continue")}</Link>
        </Button>
      </div>
    </div>
  );
}

function PickerHeader({
  tutorName,
  mode,
}: {
  tutorName: string;
  mode: LessonMode;
}) {
  const tc = useTranslations("common");
  return (
    <div>
      <Badge tone="gold">{tc("demoBadge")}</Badge>
      <h1 className="font-display mt-3 text-2xl font-bold text-michi-navy sm:text-3xl">
        {tutorName}
      </h1>
      <p className="mt-1 text-sm font-semibold text-michi-muted">
        {mode === "ONLINE" ? tc("online") : tc("inPerson")}
      </p>
    </div>
  );
}
"use client";

import { addDays, parse } from "date-fns";
import { formatInTimeZone, fromZonedTime, toZonedTime } from "date-fns-tz";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatJst, TOKYO_TZ } from "@/lib/time";

export type AvailabilityRow = {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  mode: "ONLINE" | "IN_PERSON";
};

type Props = {
  tutorId: string;
  onlineAvailable: boolean;
  inPersonAvailable: boolean;
  slots: AvailabilityRow[];
  slotDurationMinutes?: number;
};

function parseHm(hm: string): number {
  const [h, m] = hm.split(":").map(Number);
  return h * 60 + m;
}

function formatHm(totalMins: number): string {
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function expandSlotWindow(startTime: string, endTime: string, step: number): string[] {
  const start = parseHm(startTime);
  const end = parseHm(endTime);
  const times: string[] = [];
  for (let t = start; t + step <= end; t += step) {
    times.push(formatHm(t));
  }
  return times;
}

type ModeFilter = "ONLINE" | "IN_PERSON";

export function AvailabilityCalendar({
  tutorId,
  onlineAvailable,
  inPersonAvailable,
  slots,
  slotDurationMinutes = 60,
}: Props) {
  const t = useTranslations("tutorProfile");
  const tc = useTranslations("common");
  const router = useRouter();

  const initialMode: ModeFilter = onlineAvailable
    ? "ONLINE"
    : inPersonAvailable
      ? "IN_PERSON"
      : "ONLINE";

  const [mode, setMode] = useState<ModeFilter>(initialMode);
  const [weekOffset, setWeekOffset] = useState(0);

  const weekDays = useMemo(() => {
    const jstNow = toZonedTime(new Date(), TOKYO_TZ);
    const shifted = addDays(jstNow, weekOffset * 7);
    const sunday = addDays(shifted, -shifted.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(sunday, i);
      const ymd = formatInTimeZone(d, TOKYO_TZ, "yyyy-MM-dd");
      return {
        ymd,
        dow: d.getDay(),
        label: formatInTimeZone(d, TOKYO_TZ, "EEE d"),
        utc: fromZonedTime(
          parse(`${ymd} 12:00`, "yyyy-MM-dd HH:mm", new Date()),
          TOKYO_TZ,
        ),
      };
    });
  }, [weekOffset]);

  const slotsByDay = useMemo(() => {
    const map = new Map<number, Set<string>>();
    for (const row of slots) {
      if (row.mode !== mode) continue;
      const times = expandSlotWindow(
        row.startTime,
        row.endTime,
        slotDurationMinutes,
      );
      const existing = map.get(row.dayOfWeek) ?? new Set<string>();
      times.forEach((time) => existing.add(time));
      map.set(row.dayOfWeek, existing);
    }
    return map;
  }, [slots, mode, slotDurationMinutes]);

  const handlePick = (ymd: string, dow: number, time: string) => {
    const params = new URLSearchParams({ date: ymd, time });
    const modesForDay = slots.filter(
      (s) =>
        s.dayOfWeek === dow &&
        s.startTime <= time &&
        parseHm(s.endTime) >= parseHm(time) + slotDurationMinutes,
    );
    const hasOnline = modesForDay.some((s) => s.mode === "ONLINE");
    const hasInPerson = modesForDay.some((s) => s.mode === "IN_PERSON");

    if (
      onlineAvailable &&
      inPersonAvailable &&
      hasOnline &&
      hasInPerson &&
      !params.has("mode")
    ) {
      router.push(`/book/${tutorId}/type?${params.toString()}`);
      return;
    }

    const resolvedMode =
      mode === "ONLINE" || (!inPersonAvailable && onlineAvailable)
        ? "ONLINE"
        : "IN_PERSON";
    params.set("mode", resolvedMode);
    router.push(`/book/${tutorId}/confirm?${params.toString()}`);
  };

  const showModeToggle = onlineAvailable && inPersonAvailable;

  return (
    <div className="rounded-2xl border border-michi-border bg-white p-5 shadow-michi md:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <CalendarHeading title={t("weeklyCalendar")} subtitle={tc("timezoneNote")} />
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={tc("back")}
            onClick={() => setWeekOffset((w) => w - 1)}
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <span className="min-w-[10rem] text-center text-sm font-bold text-michi-navy">
            {formatJst(weekDays[0].utc, "MMM d")} – {formatJst(weekDays[6].utc, "MMM d")}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={tc("continue")}
            onClick={() => setWeekOffset((w) => w + 1)}
          >
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {showModeToggle && (
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => setMode("ONLINE")}
            className={cn(
              "rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wide",
              mode === "ONLINE"
                ? "bg-michi-accent text-white"
                : "bg-michi-wash text-michi-muted",
            )}
          >
            {t("modeOnline")}
          </button>
          <button
            type="button"
            onClick={() => setMode("IN_PERSON")}
            className={cn(
              "rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wide",
              mode === "IN_PERSON"
                ? "bg-michi-navy text-white"
                : "bg-michi-wash text-michi-muted",
            )}
          >
            {t("modeInPerson")}
          </button>
        </div>
      )}

      <p className="mt-4 text-sm font-semibold text-michi-muted">{t("selectTime")}</p>

      <div className="mt-4 grid gap-4 md:grid-cols-7">
        {weekDays.map((day) => {
          const times = Array.from(slotsByDay.get(day.dow) ?? []).sort();

          return (
            <div key={day.ymd} className="min-w-0">
              <p className="mb-2 text-center text-xs font-bold uppercase tracking-wider text-michi-subtle">
                {day.label}
              </p>
              <div className="flex flex-col gap-2">
                {times.length === 0 ? (
                  <span className="rounded-lg bg-michi-surface-muted px-2 py-3 text-center text-xs text-michi-subtle">
                    —
                  </span>
                ) : (
                  times.map((time) => (
                    <button
                      key={`${day.dow}-${time}`}
                      type="button"
                      onClick={() => handlePick(day.ymd, day.dow, time)}
                      className="rounded-lg border border-michi-border bg-michi-wash px-2 py-2.5 text-sm font-bold text-michi-navy transition hover:border-michi-accent hover:bg-michi-soft hover:text-michi-accent-strong"
                    >
                      {time}
                    </button>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CalendarHeading({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div>
      <h3 className="font-display text-lg font-bold text-michi-navy">{title}</h3>
      <p className="mt-1 text-xs text-michi-subtle">{subtitle}</p>
    </div>
  );
}
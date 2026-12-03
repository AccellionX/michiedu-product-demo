import { addMinutes, format, parse } from "date-fns";
import { fromZonedTime, toZonedTime, formatInTimeZone } from "date-fns-tz";

export const TOKYO_TZ = "Asia/Tokyo";

/** Convert a JST calendar date + "HH:mm" into a UTC Date. */
export function jstLocalToUtc(dateYmd: string, timeHm: string): Date {
  const local = parse(`${dateYmd} ${timeHm}`, "yyyy-MM-dd HH:mm", new Date());
  return fromZonedTime(local, TOKYO_TZ);
}

/** Display a UTC instant in JST. */
export function formatJst(
  utc: Date | string,
  pattern = "yyyy-MM-dd HH:mm",
): string {
  const date = typeof utc === "string" ? new Date(utc) : utc;
  return formatInTimeZone(date, TOKYO_TZ, pattern);
}

export function toJstDate(utc: Date | string): Date {
  const date = typeof utc === "string" ? new Date(utc) : utc;
  return toZonedTime(date, TOKYO_TZ);
}

export function endsAtFromStart(startsAtUtc: Date, durationMinutes: number): Date {
  return addMinutes(startsAtUtc, durationMinutes);
}

export function reminderScheduleTime(startsAtUtc: Date): Date {
  return addMinutes(startsAtUtc, -24 * 60);
}

export function jstDayOfWeek(utc: Date | string): number {
  return toJstDate(utc).getDay();
}

export function jstTimeHm(utc: Date | string): string {
  return format(toJstDate(utc), "HH:mm");
}

export function rangesOverlap(
  aStart: Date,
  aEnd: Date,
  bStart: Date,
  bEnd: Date,
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

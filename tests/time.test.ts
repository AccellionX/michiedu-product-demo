import { describe, expect, it } from "vitest";
import {
  formatJst,
  jstLocalToUtc,
  reminderScheduleTime,
  rangesOverlap,
  TOKYO_TZ,
} from "@/lib/time";

describe("UTC ↔ JST conversion", () => {
  it("converts JST local wall time to UTC", () => {
    const utc = jstLocalToUtc("2026-06-15", "18:00");
    // JST is UTC+9 → 18:00 JST = 09:00 UTC
    expect(utc.toISOString()).toBe("2026-06-15T09:00:00.000Z");
  });

  it("formats UTC instants in Asia/Tokyo", () => {
    const utc = new Date("2026-06-15T09:00:00.000Z");
    expect(formatJst(utc, "yyyy-MM-dd HH:mm")).toBe("2026-06-15 18:00");
    expect(TOKYO_TZ).toBe("Asia/Tokyo");
  });

  it("schedules reminders 24 hours before lesson start", () => {
    const start = new Date("2026-06-15T09:00:00.000Z");
    const reminder = reminderScheduleTime(start);
    expect(reminder.toISOString()).toBe("2026-06-14T09:00:00.000Z");
  });

  it("detects overlapping ranges", () => {
    const a0 = new Date("2026-01-01T10:00:00Z");
    const a1 = new Date("2026-01-01T11:00:00Z");
    const b0 = new Date("2026-01-01T10:30:00Z");
    const b1 = new Date("2026-01-01T11:30:00Z");
    expect(rangesOverlap(a0, a1, b0, b1)).toBe(true);
    expect(
      rangesOverlap(
        a0,
        a1,
        new Date("2026-01-01T11:00:00Z"),
        new Date("2026-01-01T12:00:00Z"),
      ),
    ).toBe(false);
  });
});

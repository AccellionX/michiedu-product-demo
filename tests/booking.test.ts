import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  bookLesson,
  cancelLesson,
  rescheduleLesson,
  BookingConflictError,
} from "@/lib/booking/service";
import { createTestPrisma, seedMinimal, addHours } from "./helpers";

const prisma = createTestPrisma();

describe("booking conflicts", () => {
  beforeEach(async () => {
    await seedMinimal(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("prevents double booking the same tutor start time", async () => {
    const startsAt = addHours(new Date(), 72).toISOString();

    await bookLesson({
      tutorId: "tutor_test",
      parentId: "parent_test",
      studentId: "student_test",
      mode: "ONLINE",
      startsAtIso: startsAt,
      durationMinutes: 60,
      priceJpy: 5000,
    });

    await expect(
      bookLesson({
        tutorId: "tutor_test",
        parentId: "parent_test",
        studentId: "student_test",
        mode: "ONLINE",
        startsAtIso: startsAt,
        durationMinutes: 60,
        priceJpy: 5000,
      }),
    ).rejects.toBeInstanceOf(BookingConflictError);
  });

  it("cancels lesson and frees the booking lock", async () => {
    const startsAt = addHours(new Date(), 80).toISOString();
    const lesson = await bookLesson({
      tutorId: "tutor_test",
      parentId: "parent_test",
      studentId: "student_test",
      mode: "ONLINE",
      startsAtIso: startsAt,
      durationMinutes: 60,
      priceJpy: 5000,
    });

    await cancelLesson(lesson.id, "test_cancel");
    const locks = await prisma.bookingLock.count({
      where: { lessonId: lesson.id },
    });
    expect(locks).toBe(0);

    const reminders = await prisma.reminderJob.findMany({
      where: { lessonId: lesson.id },
    });
    expect(reminders.every((r) => r.status === "CANCELLED")).toBe(true);
  });

  it("reschedules and regenerates reminders", async () => {
    const startsAt = addHours(new Date(), 90).toISOString();
    const lesson = await bookLesson({
      tutorId: "tutor_test",
      parentId: "parent_test",
      studentId: "student_test",
      mode: "ONLINE",
      startsAtIso: startsAt,
      durationMinutes: 60,
      priceJpy: 5000,
    });

    const newStarts = addHours(new Date(), 100).toISOString();
    const updated = await rescheduleLesson(lesson.id, newStarts);
    expect(updated.startsAt.toISOString()).toBe(
      new Date(newStarts).toISOString(),
    );

    const activeReminders = await prisma.reminderJob.findMany({
      where: {
        lessonId: lesson.id,
        status: { in: ["PENDING", "CLAIMED", "FAILED"] },
      },
    });
    expect(activeReminders.length).toBeGreaterThanOrEqual(1);
  });
});

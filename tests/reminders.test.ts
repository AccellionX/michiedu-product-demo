import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { ReminderStatus } from "@prisma/client";
import {
  scheduleLessonReminder,
  reminderIdempotencyKey,
} from "@/lib/reminders/scheduler";
import {
  claimNextReminderJob,
  processReminderJob,
} from "@/lib/reminders/worker";
import { reminderScheduleTime } from "@/lib/time";
import {
  createTestPrisma,
  seedMinimal,
  createFutureLesson,
} from "./helpers";

const prisma = createTestPrisma();

describe("reminder engine", () => {
  beforeEach(async () => {
    await seedMinimal(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("suppresses duplicate reminder scheduling via idempotency key", async () => {
    const lesson = await createFutureLesson(prisma, {
      tutorId: "tutor_test",
      parentId: "parent_test",
      studentId: "student_test",
    });

    const first = await scheduleLessonReminder(lesson.id);
    const second = await scheduleLessonReminder(lesson.id);
    expect(first?.id).toBeTruthy();
    expect(second?.id).toBe(first?.id);

    const count = await prisma.reminderJob.count({
      where: { lessonId: lesson.id },
    });
    expect(count).toBe(1);

    const audits = await prisma.auditLog.count({
      where: { action: "reminder.duplicate_suppressed" },
    });
    expect(audits).toBeGreaterThanOrEqual(1);

    const key = reminderIdempotencyKey(
      lesson.id,
      "line",
      reminderScheduleTime(lesson.startsAt),
    );
    expect(first?.idempotencyKey).toBe(key);
  });

  it("atomically claims so concurrent workers cannot both win", async () => {
    const lesson = await createFutureLesson(prisma, {
      tutorId: "tutor_test",
      parentId: "parent_test",
      studentId: "student_test",
    });
    const job = await scheduleLessonReminder(lesson.id);
    // Make it due now
    await prisma.reminderJob.update({
      where: { id: job!.id },
      data: { scheduledFor: new Date(Date.now() - 1000), nextAttemptAt: new Date(Date.now() - 1000) },
    });

    const [a, b] = await Promise.all([
      claimNextReminderJob(),
      claimNextReminderJob(),
    ]);

    const winners = [a, b].filter(Boolean);
    expect(winners.length).toBe(1);
    expect(winners[0]?.status).toBe(ReminderStatus.CLAIMED);
  });

  it("retries failed deliveries with backoff and records failure", async () => {
    const lesson = await createFutureLesson(prisma, {
      tutorId: "tutor_test",
      parentId: "parent_test",
      studentId: "student_test",
    });
    const job = await scheduleLessonReminder(lesson.id);
    await prisma.reminderJob.update({
      where: { id: job!.id },
      data: {
        scheduledFor: new Date(Date.now() - 1000),
        status: ReminderStatus.PENDING,
      },
    });

    const result = await processReminderJob(job!.id, { forceFail: true });
    expect(result.skipped).toBe(false);
    expect(result.job.status).toBe(ReminderStatus.FAILED);
    expect(result.job.nextAttemptAt).toBeTruthy();

    const deliveries = await prisma.notificationDelivery.findMany({
      where: { reminderJobId: job!.id },
    });
    expect(deliveries.some((d) => d.status === "FAILED")).toBe(true);
  });

  it("does not blind-retry ambiguous delivery outcomes", async () => {
    const lesson = await createFutureLesson(prisma, {
      tutorId: "tutor_test",
      parentId: "parent_test",
      studentId: "student_test",
    });
    const job = await scheduleLessonReminder(lesson.id);
    await prisma.reminderJob.update({
      where: { id: job!.id },
      data: { scheduledFor: new Date(Date.now() - 1000) },
    });

    const result = await processReminderJob(job!.id, { ambiguous: true });
    expect(result.job.status).toBe(ReminderStatus.FAILED);
    expect(result.job.nextAttemptAt).toBeNull();
  });

  it("skips reprocessing an already-sent reminder (idempotent replay)", async () => {
    const lesson = await createFutureLesson(prisma, {
      tutorId: "tutor_test",
      parentId: "parent_test",
      studentId: "student_test",
    });
    const job = await scheduleLessonReminder(lesson.id);
    await prisma.reminderJob.update({
      where: { id: job!.id },
      data: { scheduledFor: new Date(Date.now() - 1000) },
    });

    const first = await processReminderJob(job!.id);
    expect(first.skipped).toBe(false);
    expect(first.job.status).toBe(ReminderStatus.SENT);

    const second = await processReminderJob(job!.id);
    expect(second.skipped).toBe(true);
  });
});

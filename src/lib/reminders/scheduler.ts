import { ReminderStatus } from "@prisma/client";
import { prisma, writeAudit } from "@/lib/db";
import { reminderScheduleTime } from "@/lib/time";

export function reminderIdempotencyKey(
  lessonId: string,
  channel: string,
  scheduledFor: Date,
): string {
  return `reminder:${channel}:${lessonId}:${scheduledFor.toISOString()}`;
}

export async function scheduleLessonReminder(
  lessonId: string,
  channel: "line" | "wechat" = "line",
) {
  const lesson = await prisma.lesson.findUniqueOrThrow({
    where: { id: lessonId },
  });

  if (
    lesson.status === "CANCELLED" ||
    lesson.status === "COMPLETED"
  ) {
    return null;
  }

  const scheduledFor = reminderScheduleTime(lesson.startsAt);
  const idempotencyKey = reminderIdempotencyKey(
    lessonId,
    channel,
    scheduledFor,
  );

  try {
    const job = await prisma.reminderJob.create({
      data: {
        lessonId,
        channel,
        scheduledFor,
        idempotencyKey,
        status: ReminderStatus.PENDING,
        nextAttemptAt: scheduledFor,
      },
    });

    await writeAudit({
      action: "reminder.scheduled",
      entityType: "ReminderJob",
      entityId: job.id,
      parentId: lesson.parentId,
      detail: { idempotencyKey, scheduledFor: scheduledFor.toISOString() },
    });

    return job;
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.includes("Unique constraint") ||
        err.message.includes("UNIQUE constraint"))
    ) {
      const existing = await prisma.reminderJob.findUnique({
        where: { idempotencyKey },
      });
      await writeAudit({
        action: "reminder.duplicate_suppressed",
        entityType: "ReminderJob",
        entityId: existing?.id,
        parentId: lesson.parentId,
        detail: { idempotencyKey },
      });
      return existing;
    }
    throw err;
  }
}

export async function cancelLessonReminders(
  lessonId: string,
  reason: string,
) {
  const result = await prisma.reminderJob.updateMany({
    where: {
      lessonId,
      status: {
        in: [ReminderStatus.PENDING, ReminderStatus.CLAIMED, ReminderStatus.FAILED],
      },
    },
    data: {
      status: ReminderStatus.CANCELLED,
      cancelledReason: reason,
    },
  });

  await writeAudit({
    action: "reminder.cancelled",
    entityType: "Lesson",
    entityId: lessonId,
    detail: { reason, count: result.count },
  });

  return result;
}

import {
  LessonMode,
  LessonStatus,
  type Lesson,
  type Prisma,
} from "@prisma/client";
import { prisma, writeAudit } from "@/lib/db";
import { endsAtFromStart, rangesOverlap } from "@/lib/time";
import { scheduleLessonReminder, cancelLessonReminders } from "@/lib/reminders/scheduler";
import { z } from "zod";

export const bookLessonSchema = z.object({
  tutorId: z.string().min(1),
  parentId: z.string().min(1),
  studentId: z.string().min(1),
  mode: z.enum(["ONLINE", "IN_PERSON"]),
  startsAtIso: z.string().datetime(),
  durationMinutes: z.number().int().min(30).max(180),
  priceJpy: z.number().int().positive(),
  locationNote: z.string().optional(),
});

export type BookLessonInput = z.infer<typeof bookLessonSchema>;

export class BookingConflictError extends Error {
  constructor(message = "This time slot is no longer available") {
    super(message);
    this.name = "BookingConflictError";
  }
}

async function findConflictingLesson(
  tx: Prisma.TransactionClient,
  tutorId: string,
  startsAt: Date,
  endsAt: Date,
  excludeLessonId?: string,
) {
  const candidates = await tx.lesson.findMany({
    where: {
      tutorId,
      status: { in: [LessonStatus.PENDING, LessonStatus.CONFIRMED] },
      ...(excludeLessonId ? { id: { not: excludeLessonId } } : {}),
      startsAt: { lt: endsAt },
      endsAt: { gt: startsAt },
    },
  });
  return candidates.find((l) =>
    rangesOverlap(startsAt, endsAt, l.startsAt, l.endsAt),
  );
}

export async function bookLesson(raw: BookLessonInput): Promise<Lesson> {
  const input = bookLessonSchema.parse(raw);
  const startsAt = new Date(input.startsAtIso);
  const endsAt = endsAtFromStart(startsAt, input.durationMinutes);

  try {
    const lesson = await prisma.$transaction(async (tx) => {
      const conflict = await findConflictingLesson(
        tx,
        input.tutorId,
        startsAt,
        endsAt,
      );
      if (conflict) {
        throw new BookingConflictError();
      }

      const created = await tx.lesson.create({
        data: {
          tutorId: input.tutorId,
          parentId: input.parentId,
          studentId: input.studentId,
          mode: input.mode as LessonMode,
          status: LessonStatus.CONFIRMED,
          startsAt,
          endsAt,
          durationMinutes: input.durationMinutes,
          priceJpy: input.priceJpy,
          locationNote: input.locationNote,
        },
      });

      // Unique constraint on (tutorId, startsAt) prevents concurrent double-book of same start
      await tx.bookingLock.create({
        data: {
          tutorId: input.tutorId,
          startsAt,
          endsAt,
          lessonId: created.id,
        },
      });

      return created;
    });

    await scheduleLessonReminder(lesson.id);
    await writeAudit({
      action: "lesson.booked",
      entityType: "Lesson",
      entityId: lesson.id,
      parentId: lesson.parentId,
      detail: {
        tutorId: lesson.tutorId,
        startsAt: lesson.startsAt.toISOString(),
        mode: lesson.mode,
      },
    });

    return lesson;
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.includes("Unique constraint") ||
        err.message.includes("UNIQUE constraint"))
    ) {
      throw new BookingConflictError();
    }
    throw err;
  }
}

export async function cancelLesson(lessonId: string, reason?: string) {
  const lesson = await prisma.$transaction(async (tx) => {
    const existing = await tx.lesson.findUniqueOrThrow({
      where: { id: lessonId },
    });
    if (existing.status === LessonStatus.CANCELLED) {
      return existing;
    }

    const updated = await tx.lesson.update({
      where: { id: lessonId },
      data: {
        status: LessonStatus.CANCELLED,
        cancelledAt: new Date(),
      },
    });

    await tx.bookingLock.deleteMany({ where: { lessonId } });
    return updated;
  });

  await cancelLessonReminders(lessonId, reason ?? "lesson_cancelled");
  await writeAudit({
    action: "lesson.cancelled",
    entityType: "Lesson",
    entityId: lessonId,
    parentId: lesson.parentId,
    detail: { reason: reason ?? null },
  });

  return lesson;
}

export async function rescheduleLesson(
  lessonId: string,
  newStartsAtIso: string,
  durationMinutes?: number,
) {
  const startsAt = new Date(newStartsAtIso);

  const lesson = await prisma.$transaction(async (tx) => {
    const existing = await tx.lesson.findUniqueOrThrow({
      where: { id: lessonId },
    });
    const duration = durationMinutes ?? existing.durationMinutes;
    const endsAt = endsAtFromStart(startsAt, duration);

    const conflict = await findConflictingLesson(
      tx,
      existing.tutorId,
      startsAt,
      endsAt,
      lessonId,
    );
    if (conflict) {
      throw new BookingConflictError();
    }

    await tx.bookingLock.deleteMany({ where: { lessonId } });

    const updated = await tx.lesson.update({
      where: { id: lessonId },
      data: {
        startsAt,
        endsAt,
        durationMinutes: duration,
        status: LessonStatus.CONFIRMED,
        rescheduledFrom: existing.startsAt.toISOString(),
        cancelledAt: null,
      },
    });

    try {
      await tx.bookingLock.create({
        data: {
          tutorId: updated.tutorId,
          startsAt,
          endsAt,
          lessonId: updated.id,
        },
      });
    } catch {
      throw new BookingConflictError();
    }

    return updated;
  });

  await cancelLessonReminders(lessonId, "lesson_rescheduled");
  await scheduleLessonReminder(lessonId);
  await writeAudit({
    action: "lesson.rescheduled",
    entityType: "Lesson",
    entityId: lessonId,
    parentId: lesson.parentId,
    detail: {
      newStartsAt: lesson.startsAt.toISOString(),
      previousStartsAt: lesson.rescheduledFrom,
    },
  });

  return lesson;
}

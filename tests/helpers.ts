import { PrismaClient, LessonMode, LessonStatus } from "@prisma/client";
import { addDays, addHours } from "date-fns";

export function createTestPrisma() {
  return new PrismaClient({
    datasources: {
      db: { url: process.env.DATABASE_URL },
    },
  });
}

export async function seedMinimal(prisma: PrismaClient) {
  await prisma.notificationDelivery.deleteMany();
  await prisma.reminderJob.deleteMany();
  await prisma.bookingLock.deleteMany();
  await prisma.lesson.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.webhookEvent.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.student.deleteMany();
  await prisma.parent.deleteMany();
  await prisma.tutorAvailability.deleteMany();
  await prisma.testimonial.deleteMany();
  await prisma.tutor.deleteMany();

  const parent = await prisma.parent.create({
    data: {
      id: "parent_test",
      email: "test.parent@example.com",
      name: "Test Parent",
      lineUserId: "line-test",
    },
  });

  const student = await prisma.student.create({
    data: {
      id: "student_test",
      parentId: parent.id,
      name: "Test Student",
      grade: "IB Y1",
      subjects: JSON.stringify(["IB Economics HL"]),
    },
  });

  const tutor = await prisma.tutor.create({
    data: {
      id: "tutor_test",
      slug: "test-tutor",
      name: "Test Tutor",
      portraitUrl: "https://example.com/p.jpg",
      university: "Test U",
      subjects: JSON.stringify(["IB Economics HL"]),
      languages: JSON.stringify(["English"]),
      bioEn: "Bio",
      bioJa: "Bio",
      bioZh: "Bio",
      approachEn: "Approach",
      approachJa: "Approach",
      approachZh: "Approach",
      hourlyRateJpy: 5000,
    },
  });

  return { parent, student, tutor };
}

export async function createFutureLesson(
  prisma: PrismaClient,
  ids: { tutorId: string; parentId: string; studentId: string },
  hoursFromNow = 48,
) {
  const startsAt = addHours(new Date(), hoursFromNow);
  const endsAt = addHours(startsAt, 1);
  const lesson = await prisma.lesson.create({
    data: {
      tutorId: ids.tutorId,
      parentId: ids.parentId,
      studentId: ids.studentId,
      mode: LessonMode.ONLINE,
      status: LessonStatus.CONFIRMED,
      startsAt,
      endsAt,
      durationMinutes: 60,
      priceJpy: 5000,
    },
  });
  await prisma.bookingLock.create({
    data: {
      tutorId: ids.tutorId,
      startsAt,
      endsAt,
      lessonId: lesson.id,
    },
  });
  return lesson;
}

export { addDays, addHours };

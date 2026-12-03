import { notFound } from "next/navigation";
import { redirect } from "@/i18n/navigation";
import { LessonMode } from "@prisma/client";
import { ConfirmBooking } from "@/components/booking/confirm-booking";
import { prisma } from "@/lib/db";
import { getTutorBySlugOrId } from "@/lib/tutors";

export const dynamic = "force-dynamic";

export default async function BookConfirmPage({
  params,
  searchParams,
}: {
  params: Promise<{ tutorId: string; locale: string }>;
  searchParams: Promise<{
    mode?: string;
    date?: string;
    time?: string;
    duration?: string;
    studentId?: string;
  }>;
}) {
  const { tutorId, locale } = await params;
  const query = await searchParams;
  const tutor = await getTutorBySlugOrId(tutorId);
  if (!tutor) notFound();

  const { date, time, duration, studentId, mode: modeParam } = query;
  if (!date || !time || !duration || !studentId) {
    redirect({
      href: {
        pathname: `/book/${tutor.slug}/availability`,
        query: { mode: modeParam ?? "ONLINE" },
      },
      locale,
    });
  }

  const dateYmd = date as string;
  const timeHm = time as string;
  const durationMinutes = Number(duration);

  const student = await prisma.student.findUnique({
    where: { id: studentId },
  });
  if (!student) notFound();

  const mode =
    modeParam === "IN_PERSON" ? LessonMode.IN_PERSON : LessonMode.ONLINE;
  const priceJpy = Math.round(
    tutor.hourlyRateJpy * (durationMinutes / 60),
  );

  return (
    <section className="michi-container py-10 sm:py-14">
      <div className="mx-auto max-w-xl">
        <ConfirmBooking
          tutorId={tutor.id}
          tutorSlug={tutor.slug}
          tutorName={tutor.name}
          mode={mode}
          dateYmd={dateYmd}
          timeHm={timeHm}
          durationMinutes={durationMinutes}
          studentId={student.id}
          studentName={student.name}
          priceJpy={priceJpy}
        />
      </div>
    </section>
  );
}
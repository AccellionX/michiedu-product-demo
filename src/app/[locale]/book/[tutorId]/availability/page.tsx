import { notFound } from "next/navigation";
import { LessonMode } from "@prisma/client";
import { AvailabilityPicker } from "@/components/booking/availability-picker";
import { DEMO_PARENT_ID } from "@/lib/demo";
import { prisma } from "@/lib/db";
import { getTutorBySlugOrId } from "@/lib/tutors";

export const dynamic = "force-dynamic";

export default async function BookAvailabilityPage({
  params,
  searchParams,
}: {
  params: Promise<{ tutorId: string; locale: string }>;
  searchParams: Promise<{ mode?: string }>;
}) {
  const { tutorId } = await params;
  const { mode: modeParam } = await searchParams;
  const tutor = await getTutorBySlugOrId(tutorId);
  if (!tutor) notFound();

  const mode =
    modeParam === "IN_PERSON" ? LessonMode.IN_PERSON : LessonMode.ONLINE;

  const students = await prisma.student.findMany({
    where: { parentId: DEMO_PARENT_ID },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  return (
    <section className="michi-container py-10 sm:py-14">
      <div className="mx-auto max-w-xl">
        <AvailabilityPicker
          tutorSlug={tutor.slug}
          tutorName={tutor.name}
          mode={mode}
          availability={tutor.availability}
          durations={tutor.lessonDurations}
          students={students}
        />
      </div>
    </section>
  );
}
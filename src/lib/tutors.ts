import { prisma } from "@/lib/db";

export async function getTutorBySlugOrId(slugOrId: string) {
  return prisma.tutor.findFirst({
    where: {
      OR: [{ slug: slugOrId }, { id: slugOrId }],
    },
    include: { availability: true },
  });
}
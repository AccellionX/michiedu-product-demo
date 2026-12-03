import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { DEMO_PARENT_ID } from "@/lib/demo";

const studentSchema = z.object({
  parentId: z.string().min(1).default(DEMO_PARENT_ID),
  name: z.string().min(1),
  grade: z.string().min(1),
  school: z.string().optional(),
  subjects: z.string().min(1),
  goals: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const body = studentSchema.parse(await request.json());
    const subjectList = body.subjects
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const student = await prisma.student.create({
      data: {
        parentId: body.parentId,
        name: body.name,
        grade: body.grade,
        school: body.school,
        subjects: JSON.stringify(subjectList),
        goals: body.goals,
      },
    });

    return NextResponse.json({ student });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: "validation", issues: err.issues },
        { status: 400 },
      );
    }
    console.error(err);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
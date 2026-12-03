import { NextResponse } from "next/server";
import { z } from "zod";
import { writeAudit } from "@/lib/db";
import { DEMO_PARENT_ID } from "@/lib/demo";

const consultationSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional(),
  topic: z.string().optional(),
  message: z.string().optional(),
  preferredTime: z.string().optional(),
  parentId: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const body = consultationSchema.parse(await request.json());
    await writeAudit({
      action: "consultation.requested",
      entityType: "Consultation",
      parentId: body.parentId ?? DEMO_PARENT_ID,
      detail: {
        name: body.name,
        email: body.email,
        topic: body.topic ?? null,
        preferredTime: body.preferredTime ?? null,
      },
    });
    return NextResponse.json({ ok: true });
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
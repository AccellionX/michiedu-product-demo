import { NextResponse } from "next/server";
import { z } from "zod";
import {
  bookLesson,
  cancelLesson,
  rescheduleLesson,
  BookingConflictError,
} from "@/lib/booking/service";

const rescheduleSchema = z.object({
  lessonId: z.string().min(1),
  newStartsAtIso: z.string().datetime(),
  durationMinutes: z.number().int().min(30).max(180).optional(),
});

const cancelSchema = z.object({
  lessonId: z.string().min(1),
  reason: z.string().optional(),
});

function handleError(err: unknown) {
  if (err instanceof BookingConflictError) {
    return NextResponse.json(
      { error: "conflict", message: err.message },
      { status: 409 },
    );
  }
  if (err instanceof z.ZodError) {
    return NextResponse.json(
      { error: "validation", issues: err.issues },
      { status: 400 },
    );
  }
  console.error(err);
  return NextResponse.json({ error: "server" }, { status: 500 });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const lesson = await bookLesson(body);
    return NextResponse.json({ lesson });
  } catch (err) {
    return handleError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    const body = rescheduleSchema.parse(await request.json());
    const lesson = await rescheduleLesson(
      body.lessonId,
      body.newStartsAtIso,
      body.durationMinutes,
    );
    return NextResponse.json({ lesson });
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(request: Request) {
  try {
    const body = cancelSchema.parse(await request.json());
    const lesson = await cancelLesson(body.lessonId, body.reason);
    return NextResponse.json({ lesson });
  } catch (err) {
    return handleError(err);
  }
}
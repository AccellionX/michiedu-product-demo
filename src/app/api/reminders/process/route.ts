import { NextResponse } from "next/server";
import { z } from "zod";
import { processDueReminders } from "@/lib/reminders/worker";

const bodySchema = z.object({
  limit: z.number().int().min(1).max(50).optional(),
});

export async function POST(request: Request) {
  try {
    const body = bodySchema.parse(
      await request.json().catch(() => ({})),
    );
    const results = await processDueReminders(body.limit ?? 10);
    return NextResponse.json({
      count: results.length,
      results: results.map((r) => ({
        skipped: r.skipped,
        jobId: r.job.id,
        status: r.job.status,
        deliveryStatus: r.delivery?.status,
      })),
    });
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
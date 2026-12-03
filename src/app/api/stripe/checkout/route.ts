import { NextResponse } from "next/server";
import { z } from "zod";
import { createCheckoutSession } from "@/lib/stripe/billing";
import { DEMO_PARENT_ID } from "@/lib/demo";

const checkoutSchema = z.object({
  parentId: z.string().min(1).default(DEMO_PARENT_ID),
});

export async function POST(request: Request) {
  try {
    const body = checkoutSchema.parse(await request.json());
    const result = await createCheckoutSession(body.parentId);
    return NextResponse.json(result);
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
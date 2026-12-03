import { NextResponse } from "next/server";
import { z } from "zod";
import { cancelSubscription } from "@/lib/stripe/billing";

const cancelSchema = z.object({
  subscriptionId: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const body = cancelSchema.parse(await request.json());
    const subscription = await cancelSubscription(body.subscriptionId);
    return NextResponse.json({ subscription });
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
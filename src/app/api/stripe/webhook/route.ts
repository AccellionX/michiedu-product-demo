import { NextResponse } from "next/server";
import {
  processStripeWebhookEvent,
  verifyAndParseStripeEvent,
} from "@/lib/stripe/webhooks";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("stripe-signature");
    const parsed = await verifyAndParseStripeEvent(rawBody, signature);

    const event =
      "simulated" in parsed
        ? {
            id: parsed.id,
            type: parsed.type,
            data: parsed.data ?? {},
          }
        : {
            id: parsed.id,
            type: parsed.type,
            data: parsed.data,
          };

    const result = await processStripeWebhookEvent(event);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Webhook error";
    console.error(err);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
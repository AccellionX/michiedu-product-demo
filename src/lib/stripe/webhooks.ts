import {
  PaymentStatus,
  SubscriptionStatus,
  WebhookProcessingStatus,
} from "@prisma/client";
import type Stripe from "stripe";
import { prisma, writeAudit } from "@/lib/db";
import { getStripe, stripeMode } from "./client";

export async function verifyAndParseStripeEvent(
  rawBody: string,
  signature: string | null,
): Promise<Stripe.Event | { simulated: true; id: string; type: string; data: unknown }> {
  if (stripeMode() === "simulation" || !signature) {
    const parsed = JSON.parse(rawBody) as {
      id: string;
      type: string;
      data?: unknown;
    };
    return {
      simulated: true,
      id: parsed.id,
      type: parsed.type,
      data: parsed.data ?? {},
    };
  }

  const stripe = getStripe()!;
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    throw new Error("STRIPE_WEBHOOK_SECRET is required");
  }

  return stripe.webhooks.constructEvent(rawBody, signature, secret);
}

/**
 * Idempotent webhook processor.
 * Persists stripeEventId with a uniqueness constraint before applying business changes.
 */
export async function processStripeWebhookEvent(event: {
  id: string;
  type: string;
  data: unknown;
}) {
  // Insert-first for idempotency
  try {
    await prisma.webhookEvent.create({
      data: {
        stripeEventId: event.id,
        type: event.type,
        status: WebhookProcessingStatus.RECEIVED,
        payload: JSON.stringify(event.data),
        attemptCount: 1,
      },
    });
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.includes("Unique constraint") ||
        err.message.includes("UNIQUE constraint"))
    ) {
      const existing = await prisma.webhookEvent.findUnique({
        where: { stripeEventId: event.id },
      });
      await writeAudit({
        action: "stripe.webhook_duplicate",
        entityType: "WebhookEvent",
        entityId: existing?.id,
        detail: { stripeEventId: event.id, type: event.type },
      });
      return {
        duplicate: true as const,
        status: existing?.status ?? WebhookProcessingStatus.DUPLICATE,
        event: existing,
      };
    }
    throw err;
  }

  try {
    await applyStripeBusinessLogic(event);

    const updated = await prisma.webhookEvent.update({
      where: { stripeEventId: event.id },
      data: {
        status: WebhookProcessingStatus.PROCESSED,
        processedAt: new Date(),
      },
    });

    await writeAudit({
      action: "stripe.webhook_processed",
      entityType: "WebhookEvent",
      entityId: updated.id,
      detail: { type: event.type, stripeEventId: event.id },
    });

    return { duplicate: false as const, status: updated.status, event: updated };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    const updated = await prisma.webhookEvent.update({
      where: { stripeEventId: event.id },
      data: {
        status: WebhookProcessingStatus.FAILED,
        processingError: message,
      },
    });

    await writeAudit({
      action: "stripe.webhook_failed",
      entityType: "WebhookEvent",
      entityId: updated.id,
      severity: "ERROR",
      detail: { type: event.type, error: message },
    });

    return { duplicate: false as const, status: updated.status, event: updated, error: message };
  }
}

async function applyStripeBusinessLogic(event: {
  id: string;
  type: string;
  data: unknown;
}) {
  const data = event.data as {
    object?: Record<string, unknown>;
  };
  const obj = data.object ?? {};

  switch (event.type) {
    case "checkout.session.completed": {
      const parentId = (obj.metadata as { parentId?: string } | undefined)
        ?.parentId;
      if (!parentId) return;
      const existing = await prisma.subscription.findFirst({
        where: { parentId, status: { in: ["ACTIVE", "SIMULATED", "TRIALING"] } },
      });
      if (existing) {
        await prisma.subscription.update({
          where: { id: existing.id },
          data: {
            status: SubscriptionStatus.ACTIVE,
            stripeCustomerId: String(obj.customer ?? ""),
            stripeSubscriptionId: String(obj.subscription ?? `sim_sub_${event.id}`),
            simulated: stripeMode() === "simulation",
            currentPeriodStart: new Date(),
            currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          },
        });
      } else {
        await prisma.subscription.create({
          data: {
            parentId,
            status: SubscriptionStatus.ACTIVE,
            stripeCustomerId: String(obj.customer ?? ""),
            stripeSubscriptionId: String(obj.subscription ?? `sim_sub_${event.id}`),
            amountJpy: 24000,
            simulated: stripeMode() === "simulation",
            currentPeriodStart: new Date(),
            currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          },
        });
      }
      break;
    }
    case "invoice.payment_succeeded": {
      const customerId = String(obj.customer ?? "");
      const sub = await prisma.subscription.findFirst({
        where: {
          OR: [
            { stripeCustomerId: customerId },
            { stripeSubscriptionId: String(obj.subscription ?? "") },
          ],
        },
      });
      if (!sub) return;
      const pi = String(obj.payment_intent ?? `pi_${event.id}`);
      await prisma.payment.upsert({
        where: { stripePaymentIntentId: pi },
        create: {
          parentId: sub.parentId,
          subscriptionId: sub.id,
          stripePaymentIntentId: pi,
          stripeInvoiceId: String(obj.id ?? ""),
          amountJpy: Number(obj.amount_paid ?? 24000),
          status: PaymentStatus.SUCCEEDED,
          paidAt: new Date(),
          simulated: stripeMode() === "simulation",
        },
        update: {
          status: PaymentStatus.SUCCEEDED,
          paidAt: new Date(),
        },
      });
      await prisma.subscription.update({
        where: { id: sub.id },
        data: { status: SubscriptionStatus.ACTIVE },
      });
      break;
    }
    case "invoice.payment_failed": {
      const customerId = String(obj.customer ?? "");
      const sub = await prisma.subscription.findFirst({
        where: {
          OR: [
            { stripeCustomerId: customerId },
            { stripeSubscriptionId: String(obj.subscription ?? "") },
          ],
        },
      });
      if (!sub) return;
      const pi = String(obj.payment_intent ?? `pi_fail_${event.id}`);
      await prisma.payment.upsert({
        where: { stripePaymentIntentId: pi },
        create: {
          parentId: sub.parentId,
          subscriptionId: sub.id,
          stripePaymentIntentId: pi,
          amountJpy: Number(obj.amount_due ?? 24000),
          status: PaymentStatus.FAILED,
          failureReason: "invoice.payment_failed",
          simulated: stripeMode() === "simulation",
        },
        update: {
          status: PaymentStatus.FAILED,
          failureReason: "invoice.payment_failed",
        },
      });
      await prisma.subscription.update({
        where: { id: sub.id },
        data: { status: SubscriptionStatus.PAST_DUE },
      });
      break;
    }
    case "customer.subscription.deleted": {
      const stripeSubId = String(obj.id ?? "");
      const sub = await prisma.subscription.findFirst({
        where: { stripeSubscriptionId: stripeSubId },
      });
      if (!sub) return;
      await prisma.subscription.update({
        where: { id: sub.id },
        data: { status: SubscriptionStatus.CANCELLED, cancelAtPeriodEnd: false },
      });
      break;
    }
    default: {
      await prisma.webhookEvent.update({
        where: { stripeEventId: event.id },
        data: { status: WebhookProcessingStatus.IGNORED },
      });
    }
  }
}

export async function retryFailedWebhook(stripeEventId: string) {
  const existing = await prisma.webhookEvent.findUniqueOrThrow({
    where: { stripeEventId },
  });

  if (existing.status === WebhookProcessingStatus.PROCESSED) {
    return { duplicate: true as const, event: existing };
  }

  await prisma.webhookEvent.update({
    where: { stripeEventId },
    data: {
      attemptCount: { increment: 1 },
      status: WebhookProcessingStatus.RECEIVED,
      processingError: null,
    },
  });

  // Delete and reprocess would break uniqueness — instead re-apply business logic
  const payload = JSON.parse(existing.payload) as unknown;
  try {
    await applyStripeBusinessLogic({
      id: existing.stripeEventId,
      type: existing.type,
      data: payload,
    });
    const updated = await prisma.webhookEvent.update({
      where: { stripeEventId },
      data: {
        status: WebhookProcessingStatus.PROCESSED,
        processedAt: new Date(),
      },
    });
    return { duplicate: false as const, event: updated };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    const updated = await prisma.webhookEvent.update({
      where: { stripeEventId },
      data: {
        status: WebhookProcessingStatus.FAILED,
        processingError: message,
      },
    });
    return { duplicate: false as const, event: updated, error: message };
  }
}

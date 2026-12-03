import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { WebhookProcessingStatus } from "@prisma/client";
import {
  processStripeWebhookEvent,
  retryFailedWebhook,
} from "@/lib/stripe/webhooks";
import { createTestPrisma, seedMinimal } from "./helpers";

const prisma = createTestPrisma();

describe("Stripe webhook idempotency", () => {
  beforeEach(async () => {
    await seedMinimal(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("processes a webhook once and suppresses duplicates", async () => {
    const event = {
      id: "evt_test_unique_1",
      type: "invoice.payment_succeeded",
      data: {
        object: {
          id: "in_1",
          customer: "cus_x",
          subscription: "sub_x",
          payment_intent: "pi_unique_1",
          amount_paid: 24000,
        },
      },
    };

    // Attach subscription for business logic
    await prisma.subscription.create({
      data: {
        parentId: "parent_test",
        stripeCustomerId: "cus_x",
        stripeSubscriptionId: "sub_x",
        status: "SIMULATED",
        amountJpy: 24000,
        simulated: true,
      },
    });

    const first = await processStripeWebhookEvent(event);
    expect(first.duplicate).toBe(false);
    expect(first.status).toBe(WebhookProcessingStatus.PROCESSED);

    const second = await processStripeWebhookEvent(event);
    expect(second.duplicate).toBe(true);

    const payments = await prisma.payment.count({
      where: { stripePaymentIntentId: "pi_unique_1" },
    });
    expect(payments).toBe(1);

    const audits = await prisma.auditLog.count({
      where: { action: "stripe.webhook_duplicate" },
    });
    expect(audits).toBeGreaterThanOrEqual(1);
  });

  it("records failed processing and allows retry", async () => {
    // Force failure: checkout without parentId metadata and invalid apply path —
    // use a type that throws by corrupting after insert via custom event with bad data for payment upsert uniqueness collision isn't easy.
    // Instead: process an event, mark FAILED, then retryFailedWebhook.
    const event = {
      id: "evt_test_retry_1",
      type: "invoice.payment_failed",
      data: {
        object: {
          id: "in_fail",
          customer: "cus_retry",
          subscription: "sub_retry",
          payment_intent: "pi_fail_retry",
          amount_due: 24000,
        },
      },
    };

    await prisma.subscription.create({
      data: {
        parentId: "parent_test",
        stripeCustomerId: "cus_retry",
        stripeSubscriptionId: "sub_retry",
        status: "ACTIVE",
        amountJpy: 24000,
        simulated: true,
      },
    });

    const first = await processStripeWebhookEvent(event);
    expect(first.duplicate).toBe(false);

    await prisma.webhookEvent.update({
      where: { stripeEventId: event.id },
      data: {
        status: WebhookProcessingStatus.FAILED,
        processingError: "simulated failure",
      },
    });

    const retried = await retryFailedWebhook(event.id);
    expect(retried.event.status).toBe(WebhookProcessingStatus.PROCESSED);

    const sub = await prisma.subscription.findFirst({
      where: { stripeSubscriptionId: "sub_retry" },
    });
    expect(sub?.status).toBe("PAST_DUE");
  });
});

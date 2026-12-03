import {
  PaymentStatus,
  SubscriptionStatus,
} from "@prisma/client";
import { prisma, writeAudit } from "@/lib/db";
import { appUrl, hasStripeCredentials } from "@/lib/config";
import { getStripe, stripeMode } from "./client";

export async function createCheckoutSession(parentId: string) {
  const parent = await prisma.parent.findUniqueOrThrow({
    where: { id: parentId },
  });

  if (!hasStripeCredentials()) {
    const existing = await prisma.subscription.findFirst({
      where: {
        parentId,
        status: { in: ["ACTIVE", "SIMULATED", "TRIALING", "PAST_DUE"] },
      },
    });

    const sub = existing
      ? await prisma.subscription.update({
          where: { id: existing.id },
          data: {
            status: SubscriptionStatus.SIMULATED,
            cancelAtPeriodEnd: false,
            planName: "Monthly Lessons (Simulated)",
            amountJpy: 24000,
            simulated: true,
            currentPeriodStart: new Date(),
            currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          },
        })
      : await prisma.subscription.create({
          data: {
            parentId,
            status: SubscriptionStatus.SIMULATED,
            planName: "Monthly Lessons (Simulated)",
            amountJpy: 24000,
            simulated: true,
            currentPeriodStart: new Date(),
            currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          },
        });

    await prisma.payment.create({
      data: {
        parentId,
        subscriptionId: sub.id,
        amountJpy: 24000,
        status: PaymentStatus.SUCCEEDED,
        simulated: true,
        paidAt: new Date(),
        stripePaymentIntentId: `sim_pi_${Date.now()}`,
      },
    });

    await writeAudit({
      action: "billing.checkout_simulated",
      entityType: "Subscription",
      entityId: sub.id,
      parentId,
      detail: { mode: "simulation" },
    });

    return {
      mode: "simulation" as const,
      url: `${appUrl()}/en/dashboard/billing?simulated=1`,
      subscriptionId: sub.id,
    };
  }

  const stripe = getStripe()!;
  const customers = await stripe.customers.list({
    email: parent.email,
    limit: 1,
  });
  const customer =
    customers.data[0] ??
    (await stripe.customers.create({
      email: parent.email,
      name: parent.name,
      metadata: { parentId },
    }));

  const priceId = process.env.STRIPE_PRICE_ID;
  if (!priceId) {
    throw new Error("STRIPE_PRICE_ID is required for Stripe Checkout");
  }

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customer.id,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${appUrl()}/en/dashboard/billing?success=1`,
    cancel_url: `${appUrl()}/en/dashboard/billing?cancelled=1`,
    metadata: { parentId },
  });

  return {
    mode: "test" as const,
    url: session.url!,
    sessionId: session.id,
  };
}

export async function cancelSubscription(subscriptionId: string) {
  const sub = await prisma.subscription.findUniqueOrThrow({
    where: { id: subscriptionId },
  });

  if (sub.stripeSubscriptionId && hasStripeCredentials()) {
    const stripe = getStripe()!;
    await stripe.subscriptions.update(sub.stripeSubscriptionId, {
      cancel_at_period_end: true,
    });
  }

  const updated = await prisma.subscription.update({
    where: { id: subscriptionId },
    data: {
      cancelAtPeriodEnd: true,
      status:
        sub.simulated || stripeMode() === "simulation"
          ? SubscriptionStatus.CANCELLED
          : sub.status,
    },
  });

  await writeAudit({
    action: "billing.subscription_cancel_requested",
    entityType: "Subscription",
    entityId: subscriptionId,
    parentId: sub.parentId,
    detail: { simulated: sub.simulated },
  });

  return updated;
}

export async function recordFailedPayment(input: {
  parentId: string;
  subscriptionId?: string;
  amountJpy: number;
  reason: string;
  stripePaymentIntentId?: string;
}) {
  const payment = await prisma.payment.create({
    data: {
      parentId: input.parentId,
      subscriptionId: input.subscriptionId,
      amountJpy: input.amountJpy,
      status: PaymentStatus.FAILED,
      failureReason: input.reason,
      simulated: !hasStripeCredentials(),
      stripePaymentIntentId:
        input.stripePaymentIntentId ?? `sim_fail_${Date.now()}`,
    },
  });

  if (input.subscriptionId) {
    await prisma.subscription.update({
      where: { id: input.subscriptionId },
      data: { status: SubscriptionStatus.PAST_DUE },
    });
  }

  await writeAudit({
    action: "billing.payment_failed",
    entityType: "Payment",
    entityId: payment.id,
    parentId: input.parentId,
    severity: "ERROR",
    detail: { reason: input.reason },
  });

  return payment;
}

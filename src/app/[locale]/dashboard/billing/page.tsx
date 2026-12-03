import { getTranslations } from "next-intl/server";
import { PaymentStatus } from "@prisma/client";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { BillingActions } from "@/components/dashboard/billing-actions";
import { Badge } from "@/components/ui/badge";
import { DEMO_PARENT_ID } from "@/lib/demo";
import { prisma } from "@/lib/db";
import { formatJst } from "@/lib/time";
import { formatJpy } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ simulated?: string; success?: string }>;
}) {
  const query = await searchParams;
  const t = await getTranslations("billing");
  const tc = await getTranslations("common");

  const subscription = await prisma.subscription.findFirst({
    where: { parentId: DEMO_PARENT_ID },
    orderBy: { createdAt: "desc" },
  });

  const payments = await prisma.payment.findMany({
    where: { parentId: DEMO_PARENT_ID },
    orderBy: { paidAt: "desc" },
    take: 12,
  });

  const failed = payments.filter((p) => p.status === PaymentStatus.FAILED);

  return (
    <section className="bg-michi-app/40 py-8 sm:py-12">
      <div className="michi-container space-y-8">
        <header>
          <Badge tone="gold">{tc("demoBadge")}</Badge>
          <h1 className="font-display mt-3 text-3xl font-bold text-michi-navy">
            {t("title")}
          </h1>
          <p className="mt-2 text-michi-muted">{t("subtitle")}</p>
          <p className="mt-3 rounded-xl bg-michi-warm px-4 py-2 text-sm text-michi-navy">
            {t("simulationBanner")}
          </p>
          {(query.simulated === "1" || query.success === "1") && (
            <p className="mt-2 text-sm font-semibold text-[var(--michi-mint-ink)]">
              {tc("simulationMode")} — payment recorded.
            </p>
          )}
        </header>
        <DashboardNav />

        {subscription && (
          <div className="rounded-2xl border border-michi-border bg-white p-5 shadow-michi">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-sm font-bold text-michi-subtle">{t("plan")}</p>
                <p className="font-display text-xl font-bold text-michi-navy">
                  {subscription.planName}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Badge tone="mint">
                    {t("status")}: {subscription.status}
                  </Badge>
                  {subscription.simulated && (
                    <Badge tone="warm">{t("stripeTestMode")}</Badge>
                  )}
                </div>
                <p className="mt-2 text-sm text-michi-muted">
                  {t("amount")}: {formatJpy(subscription.amountJpy)}
                </p>
                {subscription.currentPeriodEnd && (
                  <p className="text-sm text-michi-muted">
                    Renews {formatJst(subscription.currentPeriodEnd, "MMM d, yyyy")}
                  </p>
                )}
              </div>
              <BillingActions
                subscriptionId={subscription.id}
                cancelAtPeriodEnd={subscription.cancelAtPeriodEnd}
              />
            </div>
          </div>
        )}

        {failed.length > 0 && (
          <div>
            <h2 className="font-display text-lg font-bold text-michi-danger">
              {t("failedPayments")}
            </h2>
            <ul className="mt-2 text-sm text-michi-muted">
              {failed.map((p) => (
                <li key={p.id}>
                  {formatJpy(p.amountJpy)} — {p.failureReason}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="rounded-2xl border border-michi-border bg-white p-5 shadow-michi">
          <h2 className="font-display text-lg font-bold text-michi-navy">
            {t("history")}
          </h2>
          <ul className="mt-4 divide-y divide-michi-border">
            {payments.map((p) => (
              <li
                key={p.id}
                className="flex flex-col gap-1 py-3 text-sm sm:flex-row sm:justify-between"
              >
                <span className="font-semibold text-michi-navy">
                  {formatJpy(p.amountJpy)}
                </span>
                <span className="text-michi-muted">
                  {p.paidAt
                    ? formatJst(p.paidAt, "MMM d, yyyy")
                    : "—"}{" "}
                  · {p.status}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
import { getTranslations } from "next-intl/server";
import {
  DeliveryStatus,
  PaymentStatus,
  ReminderStatus,
  WebhookProcessingStatus,
} from "@prisma/client";
import { Badge } from "@/components/ui/badge";
import { DemoControls } from "@/components/automation/demo-controls";
import { DemoNav } from "@/components/demo/demo-nav";
import { Link } from "@/i18n/navigation";
import { DEMO_PARENT_ID } from "@/lib/demo";
import { prisma } from "@/lib/db";
import {
  hasLineCredentials,
  hasStripeCredentials,
  isDemoMode,
} from "@/lib/config";
import { stripeMode } from "@/lib/stripe/client";
import { formatJst } from "@/lib/time";
import { formatJpy } from "@/lib/utils";
import {
  Activity,
  Bell,
  CreditCard,
  RefreshCw,
  Shield,
  Webhook,
} from "lucide-react";

export const dynamic = "force-dynamic";

function StatusPill({ value }: { value: string }) {
  const tone =
    value.includes("FAILED") || value.includes("PAST_DUE")
      ? "danger"
      : value.includes("SENT") || value.includes("PROCESSED") || value === "ACTIVE"
        ? "mint"
        : value.includes("PENDING") || value.includes("RECEIVED")
          ? "warm"
          : "muted";
  return <Badge tone={tone}>{value}</Badge>;
}

function Section({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-michi-border bg-white p-4 shadow-michi sm:p-5">
      <h2 className="font-display flex items-center gap-2 text-base font-bold text-michi-navy sm:text-lg">
        <Icon className="h-5 w-5 shrink-0 text-michi-accent" />
        {title}
      </h2>
      <div className="mt-3">{children}</div>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return <p className="text-sm text-michi-muted">{message}</p>;
}

function Row({
  primary,
  secondary,
  meta,
}: {
  primary: string;
  secondary?: string;
  meta?: React.ReactNode;
}) {
  return (
    <li className="flex flex-col gap-1 border-b border-michi-border py-2.5 last:border-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-michi-navy">{primary}</p>
        {secondary && (
          <p className="truncate text-xs text-michi-muted">{secondary}</p>
        )}
      </div>
      {meta && <div className="shrink-0">{meta}</div>}
    </li>
  );
}

export default async function AutomationPage() {
  const t = await getTranslations("automation");
  const tc = await getTranslations("common");

  const [
    upcomingReminders,
    delivered,
    failedDeliveries,
    retryQueue,
    suppressedAudits,
    webhooks,
    duplicateAudits,
    subscriptions,
    failedPayments,
    conflictAudits,
    bookingLocks,
    recentActivity,
  ] = await Promise.all([
    prisma.reminderJob.findMany({
      where: {
        status: { in: [ReminderStatus.PENDING, ReminderStatus.CLAIMED] },
      },
      include: { lesson: { include: { student: true, tutor: true } } },
      orderBy: { scheduledFor: "asc" },
      take: 20,
    }),
    prisma.notificationDelivery.findMany({
      where: { status: DeliveryStatus.SENT },
      include: { reminderJob: { include: { lesson: true } } },
      orderBy: { attemptedAt: "desc" },
      take: 15,
    }),
    prisma.notificationDelivery.findMany({
      where: {
        status: { in: [DeliveryStatus.FAILED, DeliveryStatus.AMBIGUOUS] },
      },
      include: { reminderJob: true },
      orderBy: { attemptedAt: "desc" },
      take: 15,
    }),
    prisma.reminderJob.findMany({
      where: {
        status: ReminderStatus.FAILED,
        nextAttemptAt: { not: null },
      },
      orderBy: { nextAttemptAt: "asc" },
      take: 15,
    }),
    prisma.auditLog.findMany({
      where: { action: "reminder.duplicate_suppressed" },
      orderBy: { createdAt: "desc" },
      take: 15,
    }),
    prisma.webhookEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.auditLog.findMany({
      where: { action: "stripe.webhook_duplicate" },
      orderBy: { createdAt: "desc" },
      take: 15,
    }),
    prisma.subscription.findMany({
      where: { parentId: DEMO_PARENT_ID },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.payment.findMany({
      where: { status: PaymentStatus.FAILED },
      orderBy: { createdAt: "desc" },
      take: 15,
    }),
    prisma.auditLog.findMany({
      where: {
        OR: [
          { action: { contains: "conflict" } },
          { action: "booking.conflict" },
          { action: "lesson.conflict" },
        ],
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.bookingLock.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
  ]);

  const lineMode = hasLineCredentials() ? t("lineReal") : t("lineMock");
  const wechatMode = t("wechatSimulated");
  const stripeLabel =
    stripeMode() === "test" ? t("stripeTest") : t("stripeSimulation");
  const simulationBanner = isDemoMode()
    ? t("simulationBanner")
    : tc("liveCredentialsMissing");

  const duplicateWebhooks = webhooks.filter(
    (w) =>
      w.status === WebhookProcessingStatus.DUPLICATE ||
      duplicateAudits.some((a) => a.detail.includes(w.stripeEventId)),
  );

  return (
    <section className="bg-michi-app/40 py-8 sm:py-12">
      <div className="michi-container space-y-8 pb-24">
        <header className="space-y-3">
          <Badge tone="gold">{tc("demoBadge")}</Badge>
          <h1 className="font-display text-3xl font-bold text-michi-navy">
            {t("title")}
          </h1>
          <p className="max-w-2xl text-michi-muted">{t("subtitle")}</p>
          <div
            className="rounded-xl border border-sky-200 bg-gradient-to-r from-sky-50 to-blue-50 px-4 py-3 text-sm font-medium text-michi-navy"
            role="status"
          >
            <span className="font-bold text-michi-accent-strong">
              {tc("simulationMode")}:
            </span>{" "}
            {simulationBanner}
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge tone="default">{t("providerModes")}</Badge>
            <Badge tone={hasLineCredentials() ? "mint" : "warm"}>
              LINE · {lineMode}
            </Badge>
            <Badge tone="warm">WeChat · {wechatMode}</Badge>
            <Badge tone={hasStripeCredentials() ? "mint" : "warm"}>
              Stripe · {stripeLabel}
            </Badge>
          </div>
          <Link
            href="/dashboard"
            className="inline-block text-sm font-bold text-michi-accent"
          >
            ← {tc("back")}
          </Link>
        </header>

        <DemoControls />

        <div className="grid gap-4 lg:grid-cols-2">
          <Section title={t("upcomingReminders")} icon={Bell}>
            {upcomingReminders.length === 0 ? (
              <EmptyState message={t("noData")} />
            ) : (
              <ul>
                {upcomingReminders.map((job) => (
                  <Row
                    key={job.id}
                    primary={`${job.lesson.student.name} · ${job.channel}`}
                    secondary={`${formatJst(job.scheduledFor, "MMM d HH:mm")} JST · ${job.lesson.tutor.name}`}
                    meta={<StatusPill value={job.status} />}
                  />
                ))}
              </ul>
            )}
          </Section>

          <Section title={t("delivered")} icon={Bell}>
            {delivered.length === 0 ? (
              <EmptyState message={t("noData")} />
            ) : (
              <ul>
                {delivered.map((d) => (
                  <Row
                    key={d.id}
                    primary={d.previewEn ?? d.channel}
                    secondary={d.providerMessageId ?? formatJst(d.attemptedAt)}
                    meta={<StatusPill value={d.status} />}
                  />
                ))}
              </ul>
            )}
          </Section>

          <Section title={t("failed")} icon={Bell}>
            {failedDeliveries.length === 0 ? (
              <EmptyState message={t("noData")} />
            ) : (
              <ul>
                {failedDeliveries.map((d) => (
                  <Row
                    key={d.id}
                    primary={d.failureReason ?? d.channel}
                    secondary={formatJst(d.attemptedAt)}
                    meta={<StatusPill value={d.status} />}
                  />
                ))}
              </ul>
            )}
          </Section>

          <Section title={t("retryQueue")} icon={RefreshCw}>
            {retryQueue.length === 0 ? (
              <EmptyState message={t("noData")} />
            ) : (
              <ul>
                {retryQueue.map((job) => (
                  <Row
                    key={job.id}
                    primary={job.idempotencyKey}
                    secondary={
                      job.nextAttemptAt
                        ? `${t("nextRetry")} ${formatJst(job.nextAttemptAt)}`
                        : job.lastError ?? undefined
                    }
                    meta={<StatusPill value={job.status} />}
                  />
                ))}
              </ul>
            )}
          </Section>

          <Section title={t("suppressed")} icon={Shield}>
            {suppressedAudits.length === 0 ? (
              <EmptyState message={t("noData")} />
            ) : (
              <ul>
                {suppressedAudits.map((log) => (
                  <Row
                    key={log.id}
                    primary={log.action}
                    secondary={formatJst(log.createdAt)}
                    meta={<Badge tone="muted">{log.entityType}</Badge>}
                  />
                ))}
              </ul>
            )}
          </Section>

          <Section title={t("webhooks")} icon={Webhook}>
            {webhooks.length === 0 ? (
              <EmptyState message={t("noData")} />
            ) : (
              <ul>
                {webhooks.map((evt) => (
                  <Row
                    key={evt.id}
                    primary={evt.type}
                    secondary={evt.stripeEventId}
                    meta={<StatusPill value={evt.status} />}
                  />
                ))}
              </ul>
            )}
          </Section>

          <Section title={t("duplicateWebhooks")} icon={Webhook}>
            {duplicateAudits.length === 0 && duplicateWebhooks.length === 0 ? (
              <EmptyState message={t("noData")} />
            ) : (
              <ul>
                {duplicateAudits.map((log) => (
                  <Row
                    key={log.id}
                    primary={log.action}
                    secondary={formatJst(log.createdAt)}
                  />
                ))}
                {duplicateWebhooks.map((evt) => (
                  <Row
                    key={`dup-${evt.id}`}
                    primary={evt.stripeEventId}
                    secondary={evt.type}
                    meta={<StatusPill value={evt.status} />}
                  />
                ))}
              </ul>
            )}
          </Section>

          <Section title={t("subscriptions")} icon={CreditCard}>
            {subscriptions.length === 0 ? (
              <EmptyState message={t("noData")} />
            ) : (
              <ul>
                {subscriptions.map((sub) => (
                  <Row
                    key={sub.id}
                    primary={sub.planName}
                    secondary={`${formatJpy(sub.amountJpy)} · ${sub.simulated ? t("simulated") : t("live")}`}
                    meta={<StatusPill value={sub.status} />}
                  />
                ))}
              </ul>
            )}
          </Section>

          <Section title={t("failedPayments")} icon={CreditCard}>
            {failedPayments.length === 0 ? (
              <EmptyState message={t("noData")} />
            ) : (
              <ul>
                {failedPayments.map((p) => (
                  <Row
                    key={p.id}
                    primary={formatJpy(p.amountJpy)}
                    secondary={p.failureReason ?? p.stripePaymentIntentId ?? ""}
                    meta={<StatusPill value={p.status} />}
                  />
                ))}
              </ul>
            )}
          </Section>

          <Section title={t("conflicts")} icon={Shield}>
            {conflictAudits.length === 0 && bookingLocks.length === 0 ? (
              <EmptyState message={t("noData")} />
            ) : (
              <div className="space-y-4">
                {conflictAudits.length > 0 && (
                  <ul>
                    {conflictAudits.map((log) => (
                      <Row
                        key={log.id}
                        primary={log.action}
                        secondary={log.detail}
                        meta={formatJst(log.createdAt)}
                      />
                    ))}
                  </ul>
                )}
                {bookingLocks.length > 0 && (
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-michi-subtle">
                      {t("activeLocks")}
                    </p>
                    <ul className="mt-2">
                      {bookingLocks.map((lock) => (
                        <Row
                          key={lock.id}
                          primary={`${t("tutorSlot")} ${lock.tutorId}`}
                          secondary={`${formatJst(lock.startsAt)} – ${formatJst(lock.endsAt, "HH:mm")} · lesson ${lock.lessonId}`}
                        />
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </Section>

          <Section title={t("activity")} icon={Activity}>
            {recentActivity.length === 0 ? (
              <EmptyState message={t("noData")} />
            ) : (
              <ul>
                {recentActivity.map((log) => (
                  <Row
                    key={log.id}
                    primary={log.action}
                    secondary={`${log.entityType}${log.entityId ? ` · ${log.entityId}` : ""}`}
                    meta={
                      <span className="text-xs text-michi-muted">
                        {formatJst(log.createdAt)}
                        {log.severity !== "INFO" ? (
                          <Badge tone="danger" className="ml-2">
                            {log.severity}
                          </Badge>
                        ) : null}
                      </span>
                    }
                  />
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>
      <DemoNav />
    </section>
  );
}
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  ReminderStatus,
  WebhookProcessingStatus,
} from "@prisma/client";
import { prisma } from "@/lib/db";
import { DEMO_LESSON_ID, DEMO_PARENT_ID } from "@/lib/demo";
import {
  scheduleLessonReminder,
  reminderIdempotencyKey,
} from "@/lib/reminders/scheduler";
import {
  processReminderJob,
  processDueReminders,
} from "@/lib/reminders/worker";
import { processStripeWebhookEvent } from "@/lib/stripe/webhooks";
import { reminderScheduleTime } from "@/lib/time";

const bodySchema = z.object({
  action: z.enum([
    "simulate_reminder",
    "replay_reminder",
    "simulate_webhook",
    "replay_webhook",
    "simulate_failure",
    "retry_notification",
    "process_due",
  ]),
  lessonId: z.string().optional(),
  reminderJobId: z.string().optional(),
  stripeEventId: z.string().optional(),
  webhookType: z.string().optional(),
  channel: z.enum(["line", "wechat"]).optional(),
});

function serializeJob(job: {
  id: string;
  status: ReminderStatus;
  channel: string;
  scheduledFor: Date;
  attemptCount: number;
  lastError: string | null;
  idempotencyKey: string;
}) {
  return {
    id: job.id,
    status: job.status,
    channel: job.channel,
    scheduledFor: job.scheduledFor.toISOString(),
    attemptCount: job.attemptCount,
    lastError: job.lastError,
    idempotencyKey: job.idempotencyKey,
  };
}

async function ensureDuePendingJob(jobId: string) {
  const job = await prisma.reminderJob.findUniqueOrThrow({
    where: { id: jobId },
  });
  if (
    job.status === ReminderStatus.PENDING &&
    job.scheduledFor > new Date()
  ) {
    return prisma.reminderJob.update({
      where: { id: jobId },
      data: {
        scheduledFor: new Date(),
        nextAttemptAt: new Date(),
      },
    });
  }
  return job;
}

async function resolveReminderJobId(
  lessonId: string,
  reminderJobId?: string,
  channel: "line" | "wechat" = "line",
) {
  if (reminderJobId) {
    return reminderJobId;
  }
  const lesson = await prisma.lesson.findUniqueOrThrow({
    where: { id: lessonId },
  });
  const scheduledFor = reminderScheduleTime(lesson.startsAt);
  const key = reminderIdempotencyKey(lessonId, channel, scheduledFor);
  const existing = await prisma.reminderJob.findUnique({
    where: { idempotencyKey: key },
  });
  return existing?.id ?? null;
}

export async function POST(request: Request) {
  try {
    const body = bodySchema.parse(await request.json());
    const lessonId = body.lessonId ?? DEMO_LESSON_ID;
    const channel = body.channel ?? "line";

    switch (body.action) {
      case "simulate_reminder": {
        const scheduled = await scheduleLessonReminder(lessonId, channel);
        if (!scheduled) {
          return NextResponse.json({
            action: body.action,
            ok: false,
            reason: "lesson_not_eligible",
          });
        }
        const due = await ensureDuePendingJob(scheduled.id);
        const processed = await processReminderJob(due.id);
        const recentAudit = await prisma.auditLog.findMany({
          where: {
            entityId: { in: [due.id, scheduled.id] },
          },
          orderBy: { createdAt: "desc" },
          take: 5,
        });
        return NextResponse.json({
          action: body.action,
          scheduled: serializeJob(scheduled),
          processed: {
            skipped: processed.skipped,
            job: serializeJob(processed.job),
            delivery: processed.delivery
              ? {
                  id: processed.delivery.id,
                  status: processed.delivery.status,
                  providerMessageId: processed.delivery.providerMessageId,
                }
              : null,
          },
          audit: recentAudit.map((a) => ({
            action: a.action,
            severity: a.severity,
            createdAt: a.createdAt.toISOString(),
          })),
        });
      }

      case "replay_reminder": {
        const jobId =
          body.reminderJobId ??
          (await resolveReminderJobId(lessonId, undefined, channel));
        if (!jobId) {
          return NextResponse.json(
            { error: "no_reminder_job", lessonId },
            { status: 404 },
          );
        }
        const processed = await processReminderJob(jobId);
        const skipAudit = await prisma.auditLog.findFirst({
          where: {
            entityId: jobId,
            action: "reminder.skip",
          },
          orderBy: { createdAt: "desc" },
        });
        return NextResponse.json({
          action: body.action,
          processed: {
            skipped: processed.skipped,
            job: serializeJob(processed.job),
          },
          idempotent: processed.skipped,
          audit: skipAudit
            ? {
                action: skipAudit.action,
                detail: skipAudit.detail,
                createdAt: skipAudit.createdAt.toISOString(),
              }
            : null,
        });
      }

      case "simulate_webhook": {
        const stripeEventId =
          body.stripeEventId ?? `evt_demo_${Date.now()}`;
        const type = body.webhookType ?? "invoice.payment_succeeded";
        const payload = {
          object: {
            id: `in_${stripeEventId}`,
            customer: "cus_demo_sakura",
            subscription: "sub_demo_sakura",
            amount_paid: 24000,
            payment_intent: `pi_${stripeEventId}`,
          },
        };
        const result = await processStripeWebhookEvent({
          id: stripeEventId,
          type,
          data: payload,
        });
        return NextResponse.json({
          action: body.action,
          stripeEventId,
          duplicate: result.duplicate,
          status: result.status,
          eventId: result.event?.id,
          error: "error" in result ? result.error : undefined,
        });
      }

      case "replay_webhook": {
        const stripeEventId = body.stripeEventId;
        if (!stripeEventId) {
          return NextResponse.json(
            { error: "stripeEventId_required" },
            { status: 400 },
          );
        }
        const existing = await prisma.webhookEvent.findUnique({
          where: { stripeEventId },
        });
        if (!existing) {
          return NextResponse.json(
            { error: "webhook_not_found", stripeEventId },
            { status: 404 },
          );
        }
        const payload = JSON.parse(existing.payload) as unknown;
        const result = await processStripeWebhookEvent({
          id: stripeEventId,
          type: existing.type,
          data: payload,
        });
        const dupAudit = await prisma.auditLog.findFirst({
          where: {
            action: "stripe.webhook_duplicate",
            detail: { contains: stripeEventId },
          },
          orderBy: { createdAt: "desc" },
        });
        return NextResponse.json({
          action: body.action,
          stripeEventId,
          duplicate: result.duplicate,
          status:
            result.status ??
            existing.status ??
            WebhookProcessingStatus.DUPLICATE,
          suppressed: result.duplicate,
          audit: dupAudit
            ? {
                action: dupAudit.action,
                createdAt: dupAudit.createdAt.toISOString(),
              }
            : null,
        });
      }

      case "simulate_failure": {
        let job = await scheduleLessonReminder(lessonId, channel);
        if (!job) {
          return NextResponse.json({
            action: body.action,
            ok: false,
            reason: "lesson_not_eligible",
          });
        }
        if (job.status === ReminderStatus.SENT) {
          const altChannel = channel === "line" ? "wechat" : "line";
          job = (await scheduleLessonReminder(lessonId, altChannel)) ?? job;
        }
        if (job.status === ReminderStatus.SENT) {
          return NextResponse.json({
            action: body.action,
            ok: false,
            reason: "all_channels_sent",
            job: serializeJob(job),
          });
        }
        const due = await ensureDuePendingJob(job.id);
        const processed = await processReminderJob(due.id, {
          forceFail: true,
        });
        return NextResponse.json({
          action: body.action,
          processed: {
            skipped: processed.skipped,
            job: serializeJob(processed.job),
            delivery: processed.delivery
              ? {
                  id: processed.delivery.id,
                  status: processed.delivery.status,
                  failureReason: processed.delivery.failureReason,
                }
              : null,
          },
        });
      }

      case "retry_notification": {
        const jobId =
          body.reminderJobId ??
          (
            await prisma.reminderJob.findFirst({
              where: {
                lesson: { parentId: DEMO_PARENT_ID },
                status: ReminderStatus.FAILED,
              },
              orderBy: { updatedAt: "desc" },
            })
          )?.id;

        if (!jobId) {
          return NextResponse.json(
            { error: "no_failed_job" },
            { status: 404 },
          );
        }

        await prisma.reminderJob.update({
          where: { id: jobId },
          data: {
            status: ReminderStatus.FAILED,
            nextAttemptAt: new Date(),
          },
        });

        const processed = await processReminderJob(jobId);
        return NextResponse.json({
          action: body.action,
          processed: {
            skipped: processed.skipped,
            job: serializeJob(processed.job),
            delivery: processed.delivery
              ? {
                  id: processed.delivery.id,
                  status: processed.delivery.status,
                }
              : null,
          },
        });
      }

      case "process_due": {
        const results = await processDueReminders(10);
        return NextResponse.json({
          action: body.action,
          count: results.length,
          results: results.map((r) => ({
            skipped: r.skipped,
            jobId: r.job.id,
            status: r.job.status,
          })),
        });
      }

      default:
        return NextResponse.json({ error: "unknown_action" }, { status: 400 });
    }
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
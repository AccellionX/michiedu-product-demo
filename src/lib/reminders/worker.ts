import { DeliveryStatus, ReminderStatus } from "@prisma/client";
import { prisma, writeAudit } from "@/lib/db";
import { workerId } from "@/lib/config";
import { createLineProvider } from "@/lib/providers/line";
import { createWeChatProvider } from "@/lib/providers/wechat";
import { formatJst } from "@/lib/time";
import type { MessagingProvider } from "@/lib/providers/types";

const BACKOFF_SECONDS = [30, 60, 120, 300, 600];

function buildPreviews(input: {
  studentName: string;
  tutorName: string;
  startsAt: Date;
  mode: string;
}) {
  const when = formatJst(input.startsAt, "MMM d, HH:mm");
  const whenJa = formatJst(input.startsAt, "M月d日 HH:mm");
  const modeLabel =
    input.mode === "ONLINE" ? "online" : "in-person";
  const modeJa = input.mode === "ONLINE" ? "オンライン" : "対面";
  const modeZh = input.mode === "ONLINE" ? "线上" : "面授";

  const previewEn = `Reminder: ${input.studentName}'s ${modeLabel} lesson with ${input.tutorName} is tomorrow at ${when} JST.`;
  const previewJa = `リマインダー：${input.studentName}さんの${modeJa}レッスン（${input.tutorName}先生）は明日 ${whenJa}（日本時間）です。`;
  const previewZh = `提醒：${input.studentName} 与 ${input.tutorName} 的${modeZh}课程将于明天 ${when}（日本时间）开始。`;

  return { previewEn, previewJa, previewZh, text: previewEn };
}

export function getProvider(
  channel: string,
  options?: { forceFail?: boolean; ambiguous?: boolean },
): MessagingProvider {
  if (channel === "wechat") {
    return createWeChatProvider({ forceFail: options?.forceFail });
  }
  return createLineProvider(options);
}

/**
 * Atomically claim the next due reminder job.
 * Uses conditional update so concurrent workers cannot process the same job.
 */
export async function claimNextReminderJob(now = new Date()) {
  const due = await prisma.reminderJob.findFirst({
    where: {
      OR: [
        {
          status: ReminderStatus.PENDING,
          scheduledFor: { lte: now },
        },
        {
          status: ReminderStatus.FAILED,
          nextAttemptAt: { lte: now },
          attemptCount: { lt: 5 },
        },
      ],
    },
    orderBy: { scheduledFor: "asc" },
  });

  if (!due) return null;

  const claimed = await prisma.reminderJob.updateMany({
    where: {
      id: due.id,
      status: due.status,
      attemptCount: due.attemptCount,
    },
    data: {
      status: ReminderStatus.CLAIMED,
      claimedAt: now,
      claimedBy: workerId(),
      attemptCount: { increment: 1 },
    },
  });

  if (claimed.count === 0) {
    // Another worker won the race
    return null;
  }

  return prisma.reminderJob.findUnique({
    where: { id: due.id },
    include: {
      lesson: {
        include: {
          tutor: true,
          student: true,
          parent: true,
        },
      },
    },
  });
}

export async function processReminderJob(
  jobId: string,
  options?: { forceFail?: boolean; ambiguous?: boolean },
) {
  const job = await prisma.reminderJob.findUnique({
    where: { id: jobId },
    include: {
      lesson: {
        include: { tutor: true, student: true, parent: true },
      },
    },
  });

  if (!job) {
    throw new Error("Reminder job not found");
  }

  if (
    job.status === ReminderStatus.SENT ||
    job.status === ReminderStatus.CANCELLED ||
    job.status === ReminderStatus.SUPPRESSED
  ) {
    await writeAudit({
      action: "reminder.skip",
      entityType: "ReminderJob",
      entityId: job.id,
      detail: { status: job.status, reason: "terminal_state" },
    });
    return { skipped: true as const, job };
  }

  if (
    job.lesson.status === "CANCELLED" ||
    job.lesson.status === "COMPLETED"
  ) {
    const updated = await prisma.reminderJob.update({
      where: { id: job.id },
      data: {
        status: ReminderStatus.CANCELLED,
        cancelledReason: "lesson_not_active",
      },
    });
    return { skipped: true as const, job: updated };
  }

  // Ensure claimed
  if (job.status !== ReminderStatus.CLAIMED) {
    const claim = await prisma.reminderJob.updateMany({
      where: {
        id: job.id,
        status: { in: [ReminderStatus.PENDING, ReminderStatus.FAILED] },
      },
      data: {
        status: ReminderStatus.CLAIMED,
        claimedAt: new Date(),
        claimedBy: workerId(),
        attemptCount: { increment: 1 },
      },
    });
    if (claim.count === 0) {
      return { skipped: true as const, job };
    }
  }

  const previews = buildPreviews({
    studentName: job.lesson.student.name,
    tutorName: job.lesson.tutor.name,
    startsAt: job.lesson.startsAt,
    mode: job.lesson.mode,
  });

  const provider = getProvider(job.channel, options);
  const retryKey = `${job.idempotencyKey}:attempt:${job.attemptCount || 1}`;
  const to =
    job.channel === "line"
      ? job.lesson.parent.lineUserId ?? "demo-line-user"
      : job.lesson.parent.wechatOpenId ?? "demo-wechat-user";

  const result = await provider.send({
    to,
    text: previews.text,
    previewEn: previews.previewEn,
    previewJa: previews.previewJa,
    previewZh: previews.previewZh,
    retryKey,
  });

  if (result.ok) {
    const delivery = await prisma.notificationDelivery.create({
      data: {
        reminderJobId: job.id,
        channel: job.channel,
        status: DeliveryStatus.SENT,
        providerMessageId: result.providerMessageId,
        providerRetryKey: retryKey,
        previewEn: previews.previewEn,
        previewJa: previews.previewJa,
        previewZh: previews.previewZh,
      },
    });

    const updated = await prisma.reminderJob.update({
      where: { id: job.id },
      data: {
        status: ReminderStatus.SENT,
        lastError: null,
        nextAttemptAt: null,
      },
    });

    await writeAudit({
      action: "reminder.sent",
      entityType: "ReminderJob",
      entityId: job.id,
      parentId: job.lesson.parentId,
      detail: {
        providerMessageId: result.providerMessageId,
        mode: provider.mode,
        channel: job.channel,
      },
    });

    return { skipped: false as const, job: updated, delivery, result };
  }

  // Ambiguous outcomes must not be blindly retried
  if (result.ambiguous) {
    const delivery = await prisma.notificationDelivery.create({
      data: {
        reminderJobId: job.id,
        channel: job.channel,
        status: DeliveryStatus.AMBIGUOUS,
        providerRetryKey: retryKey,
        previewEn: previews.previewEn,
        previewJa: previews.previewJa,
        previewZh: previews.previewZh,
        failureReason: result.failureReason,
        ambiguous: true,
      },
    });

    const updated = await prisma.reminderJob.update({
      where: { id: job.id },
      data: {
        status: ReminderStatus.FAILED,
        lastError: result.failureReason,
        nextAttemptAt: null, // do not auto-retry ambiguous
      },
    });

    await writeAudit({
      action: "reminder.ambiguous",
      entityType: "ReminderJob",
      entityId: job.id,
      severity: "WARN",
      detail: { failureReason: result.failureReason },
    });

    return { skipped: false as const, job: updated, delivery, result };
  }

  const attempt = job.attemptCount || 1;
  const backoff = BACKOFF_SECONDS[Math.min(attempt - 1, BACKOFF_SECONDS.length - 1)];
  const nextAttemptAt =
    result.retryable && attempt < job.maxAttempts
      ? new Date(Date.now() + backoff * 1000)
      : null;

  const delivery = await prisma.notificationDelivery.create({
    data: {
      reminderJobId: job.id,
      channel: job.channel,
      status: DeliveryStatus.FAILED,
      providerRetryKey: retryKey,
      previewEn: previews.previewEn,
      previewJa: previews.previewJa,
      previewZh: previews.previewZh,
      failureReason: result.failureReason,
    },
  });

  const updated = await prisma.reminderJob.update({
    where: { id: job.id },
    data: {
      status: ReminderStatus.FAILED,
      lastError: result.failureReason,
      nextAttemptAt,
    },
  });

  await writeAudit({
    action: "reminder.failed",
    entityType: "ReminderJob",
    entityId: job.id,
    severity: "ERROR",
    detail: {
      failureReason: result.failureReason,
      nextAttemptAt: nextAttemptAt?.toISOString() ?? null,
      attempt,
    },
  });

  return { skipped: false as const, job: updated, delivery, result };
}

export async function processDueReminders(limit = 10) {
  const results = [];
  for (let i = 0; i < limit; i++) {
    const claimed = await claimNextReminderJob();
    if (!claimed) break;
    results.push(await processReminderJob(claimed.id));
  }
  return results;
}

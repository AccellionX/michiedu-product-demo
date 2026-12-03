"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { DEMO_LESSON_ID } from "@/lib/demo";
import { Loader2 } from "lucide-react";

type Action =
  | "simulate_reminder"
  | "replay_reminder"
  | "simulate_webhook"
  | "replay_webhook"
  | "simulate_failure"
  | "retry_notification"
  | "process_due";

export function DemoControls() {
  const t = useTranslations("automation");
  const tc = useTranslations("common");
  const router = useRouter();
  const [loading, setLoading] = useState<Action | null>(null);
  const [lastStripeEventId, setLastStripeEventId] = useState<string | null>(
    null,
  );
  const [result, setResult] = useState<unknown>(null);

  async function run(action: Action) {
    setLoading(action);
    setResult(null);
    const payload: Record<string, unknown> = {
      action,
      lessonId: DEMO_LESSON_ID,
    };
    if (action === "replay_webhook") {
      if (!lastStripeEventId) {
        setResult({ error: t("replayWebhookNeedsSimulate") });
        setLoading(null);
        return;
      }
      payload.stripeEventId = lastStripeEventId;
    }
    try {
      const res = await fetch("/api/demo/automation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      setResult({ httpStatus: res.status, ...data });
      if (
        typeof data === "object" &&
        data !== null &&
        "stripeEventId" in data &&
        typeof (data as { stripeEventId: unknown }).stripeEventId === "string"
      ) {
        setLastStripeEventId(
          (data as { stripeEventId: string }).stripeEventId,
        );
      }
      router.refresh();
    } catch (e) {
      setResult({
        error: e instanceof Error ? e.message : "Request failed",
      });
    } finally {
      setLoading(null);
    }
  }

  const buttons: { action: Action; label: string }[] = [
    { action: "simulate_reminder", label: t("simulateReminder") },
    { action: "replay_reminder", label: t("replayReminder") },
    { action: "simulate_webhook", label: t("simulateWebhook") },
    { action: "replay_webhook", label: t("replayWebhook") },
    { action: "simulate_failure", label: t("simulateFailure") },
    { action: "retry_notification", label: t("retryNotification") },
    { action: "process_due", label: t("processDue") },
  ];

  return (
    <div className="rounded-2xl border border-michi-border bg-white p-5 shadow-michi">
      <h2 className="font-display text-lg font-bold text-michi-navy">
        {t("demoControls")}
      </h2>
      <p className="mt-1 text-sm text-michi-muted">{t("demoControlsHint")}</p>
      {lastStripeEventId && (
        <p className="mt-2 text-xs text-michi-subtle">
          {t("lastWebhookId")}:{" "}
          <code className="rounded bg-michi-wash px-1.5 py-0.5 font-mono text-michi-navy">
            {lastStripeEventId}
          </code>
        </p>
      )}
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {buttons.map(({ action, label }) => (
          <Button
            key={action}
            variant={action === "simulate_failure" ? "outline" : "secondary"}
            size="sm"
            disabled={loading !== null}
            onClick={() => run(action)}
            className="justify-center sm:justify-start"
          >
            {loading === action ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : null}
            {loading === action ? tc("loading") : label}
          </Button>
        ))}
      </div>
      {result !== null && (
        <div className="mt-4">
          <p className="text-xs font-bold uppercase tracking-wider text-michi-subtle">
            {t("actionResult")}
          </p>
          <pre className="mt-2 max-h-64 overflow-auto rounded-xl bg-michi-navy p-3 text-xs text-sky-100">
            {JSON.stringify(result, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
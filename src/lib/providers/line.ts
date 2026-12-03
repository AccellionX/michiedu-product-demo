import { hasLineCredentials } from "@/lib/config";
import type { MessagingProvider, NotificationPayload, SendResult } from "./types";

/**
 * LINE Messaging API adapter.
 * Real mode only activates with verified LINE_CHANNEL_ACCESS_TOKEN.
 * Never claims live delivery without credentials.
 */
export function createLineProvider(
  options: { forceFail?: boolean; ambiguous?: boolean } = {},
): MessagingProvider {
  const real = hasLineCredentials();

  return {
    channel: "line",
    mode: real ? "real" : "mock",
    async send(payload: NotificationPayload): Promise<SendResult> {
      if (options.forceFail) {
        return {
          ok: false,
          failureReason: "Simulated LINE delivery failure",
          retryable: true,
        };
      }
      if (options.ambiguous) {
        return {
          ok: false,
          failureReason:
            "Ambiguous LINE response — delivery status unknown; unsafe to blind-retry",
          ambiguous: true,
          retryable: false,
        };
      }

      if (!real) {
        return {
          ok: true,
          providerMessageId: `mock-line-${payload.retryKey ?? Date.now()}`,
        };
      }

      const token = process.env.LINE_CHANNEL_ACCESS_TOKEN!;
      const res = await fetch("https://api.line.me/v2/bot/message/push", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          ...(payload.retryKey
            ? { "X-Line-Retry-Key": payload.retryKey }
            : {}),
        },
        body: JSON.stringify({
          to: payload.to,
          messages: [{ type: "text", text: payload.text }],
        }),
      });

      if (res.status === 409) {
        // Retry key already accepted — treat as success (idempotent)
        return {
          ok: true,
          providerMessageId: `line-retry-${payload.retryKey}`,
        };
      }

      if (res.status >= 500) {
        return {
          ok: false,
          failureReason: `LINE server error ${res.status}`,
          ambiguous: true,
          retryable: false,
        };
      }

      if (!res.ok) {
        const body = await res.text();
        return {
          ok: false,
          failureReason: `LINE error ${res.status}: ${body}`,
          retryable: res.status === 429,
        };
      }

      return {
        ok: true,
        providerMessageId: `line-${payload.retryKey ?? Date.now()}`,
      };
    },
  };
}

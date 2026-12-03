import type { MessagingProvider, NotificationPayload, SendResult } from "./types";

/**
 * WeChat provider interface with a clearly labelled simulated implementation.
 * Live WeChat delivery is NOT enabled in this demonstration.
 */
export function createWeChatProvider(
  options: { forceFail?: boolean } = {},
): MessagingProvider {
  return {
    channel: "wechat",
    mode: "simulated",
    async send(payload: NotificationPayload): Promise<SendResult> {
      if (options.forceFail) {
        return {
          ok: false,
          failureReason: "Simulated WeChat delivery failure",
          retryable: true,
        };
      }

      // Simulated only — no live credentials are used.
      return {
        ok: true,
        providerMessageId: `sim-wechat-${payload.retryKey ?? Date.now()}`,
      };
    },
  };
}

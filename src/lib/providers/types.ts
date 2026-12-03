export type NotificationChannel = "line" | "wechat";

export type SendResult =
  | {
      ok: true;
      providerMessageId: string;
      ambiguous?: false;
    }
  | {
      ok: false;
      failureReason: string;
      ambiguous?: boolean;
      retryable: boolean;
    };

export interface NotificationPayload {
  to: string;
  text: string;
  previewEn: string;
  previewJa: string;
  previewZh: string;
  retryKey?: string;
}

export interface MessagingProvider {
  channel: NotificationChannel;
  mode: "mock" | "real" | "simulated";
  send(payload: NotificationPayload): Promise<SendResult>;
}

export function isDemoMode(): boolean {
  if (process.env.DEMO_MODE === "true") return true;
  if (process.env.DEMO_MODE === "false") return false;
  return !process.env.STRIPE_SECRET_KEY && !process.env.LINE_CHANNEL_ACCESS_TOKEN;
}

export function hasStripeCredentials(): boolean {
  return Boolean(
    process.env.STRIPE_SECRET_KEY &&
      process.env.STRIPE_SECRET_KEY.startsWith("sk_test_"),
  );
}

export function hasLineCredentials(): boolean {
  return Boolean(process.env.LINE_CHANNEL_ACCESS_TOKEN);
}

export function appUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}

export function workerId(): string {
  return process.env.REMINDER_WORKER_ID ?? "demo-worker-1";
}

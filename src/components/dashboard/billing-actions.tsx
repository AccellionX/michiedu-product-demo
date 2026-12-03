"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { DEMO_PARENT_ID } from "@/lib/demo";

export function BillingActions({
  subscriptionId,
  cancelAtPeriodEnd,
}: {
  subscriptionId: string;
  cancelAtPeriodEnd: boolean;
}) {
  const t = useTranslations("billing");
  const tc = useTranslations("common");
  const router = useRouter();
  const [loading, setLoading] = useState<"checkout" | "cancel" | null>(null);

  async function checkout() {
    setLoading("checkout");
    const res = await fetch("/api/stripe/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ parentId: DEMO_PARENT_ID }),
    });
    const data = (await res.json()) as { url?: string };
    setLoading(null);
    if (data.url) {
      window.location.href = data.url;
    } else {
      router.refresh();
    }
  }

  async function cancelSub() {
    if (!confirm(t("cancelSub") + "?")) return;
    setLoading("cancel");
    await fetch("/api/stripe/cancel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subscriptionId }),
    });
    setLoading(null);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <Button onClick={checkout} disabled={loading !== null}>
        {loading === "checkout" ? tc("loading") : t("checkout")}
      </Button>
      {!cancelAtPeriodEnd && (
        <Button
          variant="outline"
          onClick={cancelSub}
          disabled={loading !== null}
        >
          {loading === "cancel" ? tc("loading") : t("cancelSub")}
        </Button>
      )}
    </div>
  );
}
"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { DEMO_PARENT_ID } from "@/lib/demo";

export default function ConsultationPage() {
  const t = useTranslations("consultation");
  const tc = useTranslations("common");
  const [name, setName] = useState("Sakura Tanaka");
  const [email, setEmail] = useState("sakura.parent@example.com");
  const [phone, setPhone] = useState("");
  const [topic, setTopic] = useState("");
  const [message, setMessage] = useState("");
  const [preferredTime, setPreferredTime] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await fetch("/api/demo/consultation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone: phone || undefined,
          topic,
          message,
          preferredTime,
          parentId: DEMO_PARENT_ID,
        }),
      });
      setDone(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="bg-michi-app/40 py-8 sm:py-12">
      <div className="michi-container mx-auto max-w-lg space-y-8">
        <header>
          <Badge tone="gold">{tc("demoBadge")}</Badge>
          <h1 className="font-display mt-3 text-3xl font-bold text-michi-navy">
            {t("title")}
          </h1>
          <p className="mt-2 text-michi-muted">{t("subtitle")}</p>
        </header>
        <DashboardNav />

        {done ? (
          <p className="rounded-2xl border border-michi-border bg-michi-mint/30 p-6 text-sm font-semibold text-michi-navy shadow-michi">
            {t("success")}
          </p>
        ) : (
          <form
            onSubmit={onSubmit}
            className="space-y-4 rounded-2xl border border-michi-border bg-white p-6 shadow-michi"
          >
            <div>
              <Label htmlFor="c-name">Name</Label>
              <Input
                id="c-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="c-email">Email</Label>
              <Input
                id="c-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="c-phone">Phone</Label>
              <Input
                id="c-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="c-topic">Topic</Label>
              <Input
                id="c-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="IB Economics, tutor match"
              />
            </div>
            <div>
              <Label htmlFor="c-time">Preferred time</Label>
              <Input
                id="c-time"
                value={preferredTime}
                onChange={(e) => setPreferredTime(e.target.value)}
                placeholder="Weekday evenings JST"
              />
            </div>
            <div>
              <Label htmlFor="c-message">Message</Label>
              <Textarea
                id="c-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? tc("loading") : t("submit")}
            </Button>
          </form>
        )}
      </div>
    </section>
  );
}
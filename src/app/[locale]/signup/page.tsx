"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export default function SignupPage() {
  const t = useTranslations("signup");
  const tc = useTranslations("common");
  const [name, setName] = useState("Sakura Tanaka");
  const [email, setEmail] = useState("sakura.parent@example.com");
  const [phone, setPhone] = useState("");
  const [lang, setLang] = useState("en");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await fetch("/api/demo/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone: phone || undefined,
          preferredLang: lang,
        }),
      });
      setDone(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="michi-container py-10 sm:py-14">
      <div className="mx-auto max-w-lg">
        <Badge tone="gold">{tc("demoBadge")}</Badge>
        <h1 className="font-display mt-4 text-3xl font-bold text-michi-navy">
          {t("title")}
        </h1>
        <p className="mt-2 text-michi-muted">{t("subtitle")}</p>

        {done ? (
          <div className="mt-8 rounded-2xl border border-michi-border bg-michi-mint/30 p-6 shadow-michi">
            <p className="font-semibold text-michi-navy">{t("success")}</p>
            <Button asChild className="mt-5">
              <Link href="/onboarding/student">{tc("continue")}</Link>
            </Button>
          </div>
        ) : (
          <form
            onSubmit={onSubmit}
            className="mt-8 space-y-4 rounded-2xl border border-michi-border bg-white p-6 shadow-michi"
          >
            <div>
              <Label htmlFor="name">{t("name")}</Label>
              <Input
                id="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="email">{t("email")}</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="phone">{t("phone")}</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="lang">{t("language")}</Label>
              <select
                id="lang"
                className="flex h-12 w-full rounded-xl border border-michi-border-strong bg-white px-4 text-base text-michi-navy"
                value={lang}
                onChange={(e) => setLang(e.target.value)}
              >
                <option value="en">English</option>
                <option value="ja">日本語</option>
                <option value="zh">中文</option>
              </select>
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
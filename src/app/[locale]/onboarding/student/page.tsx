"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";

export default function StudentOnboardingPage() {
  const t = useTranslations("studentSetup");
  const tc = useTranslations("common");
  const [name, setName] = useState("");
  const [grade, setGrade] = useState("");
  const [school, setSchool] = useState("");
  const [subjects, setSubjects] = useState("");
  const [goals, setGoals] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await fetch("/api/demo/student", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          grade,
          school: school || undefined,
          subjects,
          goals: goals || undefined,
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
          <div className="mt-8 rounded-2xl border border-michi-border bg-white p-6 shadow-michi">
            <p className="font-semibold text-michi-navy">{t("submit")} ✓</p>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <Button asChild>
                <Link href="/tutors">{tc("book")}</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/dashboard">{tc("continue")}</Link>
              </Button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={onSubmit}
            className="mt-8 space-y-4 rounded-2xl border border-michi-border bg-white p-6 shadow-michi"
          >
            <div>
              <Label htmlFor="studentName">{t("studentName")}</Label>
              <Input
                id="studentName"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="grade">{t("grade")}</Label>
              <Input
                id="grade"
                required
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="school">{t("school")}</Label>
              <Input
                id="school"
                value={school}
                onChange={(e) => setSchool(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="subjects">{t("subjects")}</Label>
              <Input
                id="subjects"
                required
                placeholder="IB Economics HL, Math"
                value={subjects}
                onChange={(e) => setSubjects(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="goals">{t("goals")}</Label>
              <Textarea
                id="goals"
                value={goals}
                onChange={(e) => setGoals(e.target.value)}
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
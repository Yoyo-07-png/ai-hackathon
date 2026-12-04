"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  learningGoalValues,
  qualificationValues,
  specializationValues,
  type LearningGoal,
  type StudentProfile,
} from "@/lib/profile";

export function SettingsForm({ profile }: { profile: StudentProfile }) {
  const t = useTranslations("settings");
  const common = useTranslations("common");
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [feedbackLanguage, setFeedbackLanguage] = useState(profile.feedbackLanguage);
  const [qualification, setQualification] = useState(profile.qualification || "");
  const [specialization, setSpecialization] = useState(profile.specialization || "");
  const [customSpecialization, setCustomSpecialization] = useState(profile.customSpecialization || "");
  const [institution, setInstitution] = useState(profile.institution || "");
  const [studyYear, setStudyYear] = useState(profile.studyYear || "");
  const [learningGoals, setLearningGoals] = useState<LearningGoal[]>(profile.learningGoals);

  function toggleGoal(goal: LearningGoal) {
    setLearningGoals((current) =>
      current.includes(goal) ? current.filter((value) => value !== goal) : [...current, goal],
    );
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          feedbackLanguage,
          qualification: qualification || null,
          specialization: specialization || null,
          customSpecialization: customSpecialization.trim() || null,
          institution: institution.trim() || null,
          studyYear: studyYear.trim() || null,
          learningGoals,
        }),
      });
      if (!response.ok) throw new Error(t("saveFailed"));
      toast.success(t("saved"));
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("saveFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="settings-feedback">{t("feedbackLanguage")}</Label>
          <select id="settings-feedback" value={feedbackLanguage} onChange={(event) => setFeedbackLanguage(event.target.value)} className="h-10 w-full rounded-md border bg-background px-3 text-sm">
            <option value="en">{common("language.en")}</option>
            <option value="ar">{common("language.ar")}</option>
          </select>
          <p className="text-xs text-muted-foreground">{t("feedbackHelp")}</p>
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="settings-qualification">{t("qualification")}</Label>
          <select id="settings-qualification" value={qualification} onChange={(event) => setQualification(event.target.value)} className="h-10 w-full rounded-md border bg-background px-3 text-sm" required>
            {qualificationValues.map((value) => <option key={value} value={value}>{t(`qualificationOptions.${value}`)}</option>)}
          </select>
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="settings-specialization">{t("specialization")}</Label>
          <select id="settings-specialization" value={specialization} onChange={(event) => {
            setSpecialization(event.target.value);
            if (event.target.value !== "OTHER") setCustomSpecialization("");
          }} className="h-10 w-full rounded-md border bg-background px-3 text-sm" required>
            {specializationValues.map((value) => <option key={value} value={value}>{t(`specializationOptions.${value}`)}</option>)}
          </select>
        </div>
        {specialization === "OTHER" && (
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="settings-custom-subject">{t("customSpecialization")}</Label>
            <Input id="settings-custom-subject" value={customSpecialization} onChange={(event) => setCustomSpecialization(event.target.value)} placeholder={t("customPlaceholder")} maxLength={120} required />
          </div>
        )}
        <div className="space-y-2">
          <Label htmlFor="settings-institution">{t("institution")}</Label>
          <Input id="settings-institution" value={institution} onChange={(event) => setInstitution(event.target.value)} placeholder={t("institutionPlaceholder")} maxLength={160} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="settings-study-year">{t("studyYear")}</Label>
          <Input id="settings-study-year" value={studyYear} onChange={(event) => setStudyYear(event.target.value)} placeholder={t("studyYearPlaceholder")} maxLength={80} />
        </div>
      </div>

      <fieldset className="space-y-3">
        <legend className="text-sm font-medium">{t("learningGoals")}</legend>
        <p className="text-xs text-muted-foreground">{t("learningGoalsHelp")}</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {learningGoalValues.map((goal) => {
            const checked = learningGoals.includes(goal);
            return (
              <label key={goal} className="flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-sm hover:bg-muted/30">
                <input type="checkbox" checked={checked} onChange={() => toggleGoal(goal)} className="mt-0.5 accent-primary" />
                <span>{t(`goalOptions.${goal}`)}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="flex flex-col-reverse justify-between gap-3 border-t pt-5 sm:flex-row sm:items-center">
        <Button render={<Link href="/onboarding?edit=1" />} variant="outline">{t("restartOnboarding")}</Button>
        <Button type="submit" disabled={busy}>{busy ? common("actions.saving") : common("actions.save")}</Button>
      </div>
    </form>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, GraduationCap, Sparkles } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { LanguageSwitcher } from "@/components/language-switcher";
import {
  learningGoalValues,
  qualificationValues,
  specializationValues,
  type LearningGoal,
  type StudentProfile,
} from "@/lib/profile";

type FormState = {
  qualification: string;
  specialization: string;
  customSpecialization: string;
  institution: string;
  studyYear: string;
  feedbackLanguage: string;
  learningGoals: LearningGoal[];
};

export function OnboardingWizard({
  name,
  profile,
  restart = false,
}: {
  name: string;
  profile: StudentProfile;
  restart?: boolean;
}) {
  const t = useTranslations("onboarding");
  const profileText = useTranslations("settings");
  const common = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const [step, setStep] = useState(restart ? 1 : Math.min(Math.max(profile.onboardingStep, 1), 6));
  const [busy, setBusy] = useState(false);
  const [qualification, setQualification] = useState(profile.qualification || "");
  const [specialization, setSpecialization] = useState(profile.specialization || "");
  const [customSpecialization, setCustomSpecialization] = useState(profile.customSpecialization || "");
  const [institution, setInstitution] = useState(profile.institution || "");
  const [studyYear, setStudyYear] = useState(profile.studyYear || "");
  const [feedbackLanguage, setFeedbackLanguage] = useState(profile.feedbackLanguage || locale);
  const [learningGoals, setLearningGoals] = useState<LearningGoal[]>(profile.learningGoals);

  const values: FormState = {
    qualification,
    specialization,
    customSpecialization,
    institution,
    studyYear,
    feedbackLanguage,
    learningGoals,
  };

  async function saveProgress(
    nextStep: number,
    complete = false,
  ) {
    setBusy(true);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          qualification: values.qualification || null,
          specialization: values.specialization || null,
          customSpecialization: values.customSpecialization.trim() || null,
          institution: values.institution.trim() || null,
          studyYear: values.studyYear.trim() || null,
          feedbackLanguage: values.feedbackLanguage,
          learningGoals: values.learningGoals,
          onboardingStep: nextStep,
          ...(complete ? { onboardingCompleted: true } : {}),
        }),
      });
      if (!response.ok) throw new Error(t("saveFailed"));
      if (complete) {
        router.push("/dashboard");
        router.refresh();
      } else {
        setStep(nextStep);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("saveFailed"));
    } finally {
      setBusy(false);
    }
  }

  async function continueStep() {
    if (step === 2 && !qualification) {
      toast.error(t("requiredQualification"));
      return;
    }
    if (
      step === 3 &&
      (!specialization || (specialization === "OTHER" && !customSpecialization.trim()))
    ) {
      toast.error(t("requiredSubject"));
      return;
    }
    await saveProgress(step + 1);
  }

  async function goBack() {
    if (step <= 1 || busy) return;
    setBusy(true);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ onboardingStep: step - 1 }),
      });
      if (!response.ok) throw new Error(t("saveFailed"));
      setStep((current) => current - 1);
    } catch {
      toast.error(t("saveFailed"));
    } finally {
      setBusy(false);
    }
  }

  function toggleGoal(goal: LearningGoal) {
    setLearningGoals((current) =>
      current.includes(goal) ? current.filter((item) => item !== goal) : [...current, goal],
    );
  }

  const subjectLabel =
    specialization === "OTHER" && customSpecialization.trim()
      ? customSpecialization
      : specialization
        ? profileText(`specializationOptions.${specialization}`)
        : "";

  return (
    <main className="min-h-screen bg-muted/25 px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto w-full max-w-3xl">
        <div className="mb-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-bold">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <GraduationCap className="size-5" />
            </span>
            {common("brand")}
          </div>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <span className="hidden text-xs text-muted-foreground sm:inline">{t("progressSaved")}</span>
          </div>
        </div>

        <Card className="overflow-hidden border-border/70 shadow-none">
          <div className="border-b px-5 py-5 sm:px-8">
            <div className="mb-2 flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span>{t("stepLabel", { current: step, total: 6 })}</span>
              <span>{Math.round((step / 6) * 100)}%</span>
            </div>
            <Progress value={(step / 6) * 100} className="h-1.5" />
          </div>

          <div key={step} className="min-h-[420px] px-5 py-7 sm:px-8 sm:py-9 animate-in fade-in-0 slide-in-from-bottom-2 duration-200">
            {step === 1 && (
              <div className="flex min-h-[350px] flex-col justify-center">
                <span className="mb-5 flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Sparkles className="size-6" />
                </span>
                <p className="mb-2 text-sm font-medium text-primary">{t("welcomeName", { name })}</p>
                <h1 className="max-w-xl text-3xl font-semibold tracking-tight sm:text-4xl">{t("welcomeTitle")}</h1>
                <p className="mt-3 max-w-lg text-base leading-7 text-muted-foreground">{t("welcomeText")}</p>
              </div>
            )}

            {step === 2 && (
              <section>
                <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("qualificationTitle")}</h1>
                <p className="mt-2 text-sm text-muted-foreground">{t("qualificationHelp")}</p>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {qualificationValues.map((value) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={qualification === value}
                      onClick={() => setQualification(value)}
                      className={`flex min-h-16 items-center justify-between border p-4 text-start text-sm font-medium transition-colors ${qualification === value ? "border-primary bg-primary/[0.06] text-primary" : "bg-transparent hover:border-primary/40"}`}
                    >
                      {profileText(`qualificationOptions.${value}`)}
                      {qualification === value ? <Check className="size-4 shrink-0" /> : null}
                    </button>
                  ))}
                </div>
              </section>
            )}

            {step === 3 && (
              <section>
                <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("subjectTitle")}</h1>
                <p className="mt-2 text-sm text-muted-foreground">{t("subjectHelp")}</p>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {specializationValues.map((value) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={specialization === value}
                      onClick={() => {
                        setSpecialization(value);
                        if (value !== "OTHER") setCustomSpecialization("");
                      }}
                      className={`flex min-h-14 items-center justify-between border p-4 text-start text-sm font-medium transition-colors ${specialization === value ? "border-primary bg-primary/[0.06] text-primary" : "bg-transparent hover:border-primary/40"}`}
                    >
                      {profileText(`specializationOptions.${value}`)}
                      {specialization === value ? <Check className="size-4 shrink-0" /> : null}
                    </button>
                  ))}
                </div>
                {specialization === "OTHER" && (
                  <div className="mt-5 space-y-2">
                    <Label htmlFor="custom-specialization">{t("customSubject")}</Label>
                    <Input
                      id="custom-specialization"
                      value={customSpecialization}
                      onChange={(event) => setCustomSpecialization(event.target.value)}
                      maxLength={120}
                      required
                    />
                  </div>
                )}
              </section>
            )}

            {step === 4 && (
              <section>
                <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("optionalTitle")}</h1>
                <p className="mt-2 text-sm text-muted-foreground">{t("optionalHelp")}</p>
                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="institution">{profileText("institution")}</Label>
                    <Input id="institution" value={institution} onChange={(event) => setInstitution(event.target.value)} maxLength={160} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="study-year">{profileText("studyYear")}</Label>
                    <Input id="study-year" value={studyYear} onChange={(event) => setStudyYear(event.target.value)} placeholder={profileText("studyYearPlaceholder")} maxLength={80} />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="feedback-language">{profileText("feedbackLanguage")}</Label>
                    <select id="feedback-language" value={feedbackLanguage} onChange={(event) => setFeedbackLanguage(event.target.value)} className="h-10 w-full rounded-md border bg-background px-3 text-sm">
                      <option value="en">{common("language.en")}</option>
                      <option value="ar">{common("language.ar")}</option>
                    </select>
                    <p className="text-xs text-muted-foreground">{profileText("feedbackHelp")}</p>
                  </div>
                </div>
              </section>
            )}

            {step === 5 && (
              <section>
                <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("goalsTitle")}</h1>
                <p className="mt-2 text-sm text-muted-foreground">{t("goalsHelp")}</p>
                <div className="mt-6 grid gap-2 sm:grid-cols-2">
                  {learningGoalValues.map((goal) => {
                    const selected = learningGoals.includes(goal);
                    return (
                      <button
                        key={goal}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleGoal(goal)}
                        className={`flex min-h-12 items-center gap-3 border px-3 py-2.5 text-start text-sm transition-colors ${selected ? "border-primary bg-primary/[0.06] text-primary" : "bg-transparent hover:border-primary/40"}`}
                      >
                        <span className={`flex size-5 shrink-0 items-center justify-center rounded border ${selected ? "border-primary bg-primary text-primary-foreground" : "border-input"}`}>
                          {selected ? <Check className="size-3.5" /> : null}
                        </span>
                        {profileText(`goalOptions.${goal}`)}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {step === 6 && (
              <section className="flex min-h-[350px] flex-col justify-center">
                <span className="mb-5 flex size-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                  <Check className="size-6" />
                </span>
                <h1 className="text-3xl font-semibold tracking-tight">{t("completionTitle")}</h1>
                <p className="mt-2 text-sm text-muted-foreground">{t("completionText")}</p>
                <div className="mt-6 border-y bg-muted/20 p-4 sm:p-5">
                  <h2 className="text-sm font-semibold">{t("summaryTitle")}</h2>
                  <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                    <div><dt className="text-xs text-muted-foreground">{t("summaryQualification")}</dt><dd className="mt-1 font-medium">{qualification ? profileText(`qualificationOptions.${qualification}`) : "—"}</dd></div>
                    <div><dt className="text-xs text-muted-foreground">{t("summarySubject")}</dt><dd className="mt-1 font-medium">{subjectLabel || "—"}</dd></div>
                    <div><dt className="text-xs text-muted-foreground">{t("summaryFeedback")}</dt><dd className="mt-1 font-medium">{feedbackLanguage === "ar" ? common("language.ar") : common("language.en")}</dd></div>
                    <div><dt className="text-xs text-muted-foreground">{t("summaryGoals")}</dt><dd className="mt-1 font-medium">{learningGoals.length ? learningGoals.map((goal) => profileText(`goalOptions.${goal}`)).join(locale === "ar" ? "، " : ", ") : t("summaryNoGoals")}</dd></div>
                  </dl>
                </div>
              </section>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 border-t px-5 py-4 sm:px-8">
            {step > 1 ? (
              <Button variant="ghost" onClick={() => void goBack()} disabled={busy} className="gap-2">
                <ArrowLeft className="size-4 rtl-mirror" /> {common("actions.back")}
              </Button>
            ) : <span />}
            {step === 4 ? (
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => void saveProgress(5)} disabled={busy}>{t("skipOptional")}</Button>
                <Button onClick={() => void continueStep()} disabled={busy} className="gap-2">
                  {common("actions.continue")} <ArrowRight className="size-4 rtl-mirror" />
                </Button>
              </div>
            ) : step < 6 ? (
              <Button onClick={() => void continueStep()} disabled={busy} className="gap-2">
                {common("actions.continue")} <ArrowRight className="size-4 rtl-mirror" />
              </Button>
            ) : (
              <Button onClick={() => void saveProgress(6, true)} disabled={busy} className="gap-2">
                {busy ? common("actions.saving") : t("dashboard")} <ArrowRight className="size-4 rtl-mirror" />
              </Button>
            )}
          </div>
        </Card>
      </div>
    </main>
  );
}

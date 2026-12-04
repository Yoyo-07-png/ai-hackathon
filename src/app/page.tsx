import Link from "next/link";
import {
  ArrowDownRight,
  ArrowRight,
  BookOpenCheck,
  Check,
  ChevronRight,
  FileCheck2,
  FileText,
  Lightbulb,
  ListChecks,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Button } from "@/components/ui/button";
import { getTranslations } from "next-intl/server";

const features = [
  { icon: FileText, title: "feature1Title", detail: "feature1Text" },
  { icon: ListChecks, title: "feature2Title", detail: "feature2Text" },
  { icon: Lightbulb, title: "feature3Title", detail: "feature3Text" },
];

export default async function HomePage() {
  const t = await getTranslations("home");
  const common = await getTranslations("common");
  return (
    <main className="min-h-screen overflow-hidden">
      <header className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <BookOpenCheck className="size-5" />
          </span>
          <span className="text-sm font-bold tracking-tight">{common("brand")}</span>
        </Link>
        <nav className="flex items-center gap-2">
          <ThemeToggle />
          <LanguageSwitcher />
          <Link href="/login" className="hidden px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground sm:inline-flex">
            {t("signIn")}
          </Link>
          <Button render={<Link href="/register" />} size="sm">
            {t("getStarted")} <ArrowRight className="ms-1 size-4 rtl-mirror" />
          </Button>
        </nav>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-10 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8 lg:pb-28 lg:pt-16">
        <div className="relative z-10">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/[0.05] px-3.5 py-1.5 text-xs font-medium text-primary">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            {t("builtFor")}
          </div>
          <h1 className="max-w-2xl text-4xl font-semibold leading-[1.08] tracking-[-0.045em] sm:text-5xl lg:text-[60px]">
            {t("headline")}
            <span className="mt-2 block text-primary">{t("headlineAccent")}</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
            {t("intro")}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button render={<Link href="/register" />} size="lg" className="h-12 px-5">
              {t("reviewAssignment")} <ArrowRight className="ms-2 size-4 rtl-mirror" />
            </Button>
            <Link href="#how-it-works" className="inline-flex items-center gap-2 px-2 py-3 text-sm font-medium text-muted-foreground hover:text-foreground">
              {t("howItWorks")} <ArrowDownRight className="size-4 rtl-mirror" />
            </Link>
          </div>
          <div className="mt-9 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><Check className="size-3.5 text-emerald-600" /> {t("trustBrief")}</span>
            <span className="inline-flex items-center gap-1.5"><Check className="size-3.5 text-emerald-600" /> {t("trustPrivate")}</span>
            <span className="inline-flex items-center gap-1.5"><Check className="size-3.5 text-emerald-600" /> {t("trustTeacher")}</span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[560px]">
          <div className="relative border-y border-border/80 bg-background py-4 sm:py-6">
            <div className="flex items-center justify-between border-b pb-4">
              <div className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary"><FileCheck2 className="size-4" /></span>
                <div>
                  <p className="text-sm font-semibold">{t("sampleUnit")}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{t("sampleCaption")}</p>
                </div>
              </div>
              <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-semibold text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">{t("sampleTag")}</span>
            </div>
            <div className="mt-5 flex items-center justify-between border-y bg-muted/25 px-3 py-4">
              <div>
                <p className="text-xs font-medium text-muted-foreground">{t("evidenceReadiness")}</p>
                <p className="mt-1 text-2xl font-semibold tracking-tight">{t("sampleCount", { met: 4, total: 6 })} <span className="text-sm font-medium text-muted-foreground">{t("criteriaEvidenced")}</span></p>
              </div>
              <div className="relative flex size-[62px] items-center justify-center rounded-full border-[5px] border-emerald-500/25">
                <div className="absolute inset-[-5px] rounded-full border-[5px] border-emerald-500 border-r-transparent border-b-transparent rotate-45" />
                <span className="text-sm font-bold">67%</span>
              </div>
            </div>
            <div className="mt-4 divide-y border-y">
              {[
                { id: "P1", title: t("sampleCriterion1"), status: t("evidenceFound"), tone: "green" },
                { id: "M1", title: t("sampleCriterion2"), status: t("needsDevelopment"), tone: "amber" },
                { id: "D1", title: t("sampleCriterion3"), status: t("notEvidenced"), tone: "slate" },
              ].map((item) => (
                <div key={item.id} className="flex items-center gap-3 py-3">
                  <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold ${item.tone === "green" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/35 dark:text-emerald-300" : item.tone === "amber" ? "bg-amber-100 text-amber-800 dark:bg-amber-900/35 dark:text-amber-300" : "bg-muted text-muted-foreground"}`}>{item.id}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium sm:text-sm">{item.title}</p>
                    <p className={`mt-1 text-[11px] ${item.tone === "green" ? "text-emerald-700 dark:text-emerald-300" : item.tone === "amber" ? "text-amber-700 dark:text-amber-300" : "text-muted-foreground"}`}>{item.status}</p>
                  </div>
                  <ChevronRight className="size-4 text-muted-foreground/60 rtl-mirror" />
                </div>
              ))}
            </div>
            <div className="mt-4 flex gap-2 border-s-2 border-primary/30 bg-primary/[0.035] px-3.5 py-3">
              <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" />
              <p className="text-xs leading-relaxed text-muted-foreground"><span className="font-semibold text-foreground">{t("nextStep")}</span> {t("sampleNextStep")}</p>
            </div>
            <div className="mt-4 flex items-center gap-2 border-t pt-3 text-[10px] text-muted-foreground">
              <ShieldCheck className="size-3.5 text-emerald-600" /> {t("advisoryShort")}
            </div>
          </div>
          <div className="mt-4 hidden items-center gap-3 border-y border-border/80 bg-muted/20 px-3.5 py-3 sm:flex">
            <span className="flex size-9 items-center justify-center bg-violet-100 text-primary dark:bg-violet-900/35"><Lightbulb className="size-4" /></span>
            <div><p className="text-xs font-semibold">{t("usefulStep")}</p><p className="mt-0.5 text-[10px] text-muted-foreground">{t("notGrade")}</p></div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="border-y bg-muted/25 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">{t("workflowEyebrow")}</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">{t("workflowTitle")}</h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-muted-foreground">{t("workflowIntro")}</p>
          </div>
          <div className="grid divide-y border-y md:grid-cols-3 md:divide-x md:divide-y-0">
            {features.map(({ icon: Icon, title, detail }, index) => (
              <article key={title} className="py-6 md:px-6">
                <div className="flex items-center justify-between">
                  <span className="flex size-10 items-center justify-center bg-primary/10 text-primary"><Icon className="size-5" /></span>
                  <span className="text-xs font-semibold text-muted-foreground">0{index + 1}</span>
                </div>
                <h3 className="mt-5 text-base font-semibold">{t(title)}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{t(detail)}</p>
              </article>
            ))}
          </div>
          <div className="mt-6 flex flex-col items-start justify-between gap-4 border-y border-primary/15 bg-primary/[0.025] px-4 py-5 sm:flex-row sm:items-center sm:px-7">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />
              <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{t("advisoryText")}</p>
            </div>
            <Button render={<Link href="/register" />} variant="outline" className="shrink-0">
              {t("createWorkspace")} <ArrowRight className="ms-2 size-4 rtl-mirror" />
            </Button>
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-7 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>{common("brand")}</p>
        <p>{t("footer")}</p>
      </footer>
    </main>
  );
}

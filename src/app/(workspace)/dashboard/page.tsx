import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BookOpenCheck, CircleHelp, FileCheck2, FilePlus2, Sparkles } from "lucide-react";
import { AssignmentList } from "@/components/assignment-list";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { formatDate } from "@/lib/format";
import { getLocale, getTranslations } from "next-intl/server";
import { profileResponseSelect, parseLearningGoals } from "@/lib/profile";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata");
  return { title: t("dashboard") };
}

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const [t, profileText, locale, profile, assignments] = await Promise.all([
    getTranslations("dashboard"),
    getTranslations("settings"),
    getLocale(),
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: profileResponseSelect,
    }),
    prisma.assignment.findMany({
    where: { userId: session.user.id },
    orderBy: { updatedAt: "desc" },
    include: {
      files: { select: { id: true, extractionStatus: true } },
      reports: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: { results: { select: { status: true } } },
      },
    },
    }),
  ]);
  if (!profile) redirect("/login");
  const reviewed = assignments.filter((assignment) => assignment.reports.length > 0);
  const allResults = reviewed.flatMap((assignment) => assignment.reports[0].results);
  const metCount = allResults.filter((result) => result.status === "MET").length;
  const needsWork = allResults.filter((result) => result.status !== "MET").length;
  const greetingName = session.user.name.trim().split(/\s+/)[0] || session.user.name;
  const learningGoals = parseLearningGoals(profile.learningGoals);
  const subject = profile.specialization === "OTHER"
    ? profile.customSpecialization
    : profile.specialization
      ? profileText(`specializationOptions.${profile.specialization}`)
      : null;
  const focus = profile.specialization === "INFORMATION_TECHNOLOGY" || profile.specialization === "COMPUTING"
    ? t("itFocus")
    : profile.specialization === "BUSINESS"
      ? t("businessFocus")
      : profile.specialization === "ENGINEERING"
        ? t("engineeringFocus")
        : subject
          ? t("generalFocus", { subject })
          : null;

  return (
    <div className="space-y-8">
      <section className="border-y border-border/70 bg-muted/20 px-5 py-7 sm:px-8 sm:py-9">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-xl">
            <p className="inline-flex items-center gap-2 text-xs font-medium text-primary"><Sparkles className="size-3.5" /> {t("workspace")}</p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">{t("welcome", { name: greetingName })}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{t("intro")}</p>
          </div>
          <Button render={<Link href="/assignments/new" />} className="w-fit">
            <FilePlus2 className="me-2 size-4" /> {t("reviewAssignment")} <ArrowRight className="ms-2 size-4 rtl-mirror" />
          </Button>
        </div>
      </section>

      <section aria-label={t("progress")} className="grid divide-y border-y sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {[
          { title: t("reviewed"), value: reviewed.length, note: t("totalAssignments", { count: assignments.length }), icon: BookOpenCheck, tone: "violet" },
          { title: t("criteriaEvidenced"), value: metCount, note: t("latestReports"), icon: FileCheck2, tone: "green" },
          { title: t("criteriaToStrengthen"), value: needsWork, note: t("nextEdit"), icon: CircleHelp, tone: "amber" },
        ].map((stat) => (
          <Card key={stat.title} className="border-y-0">
            <CardContent className="flex items-start justify-between px-4 py-5 sm:px-5">
              <div>
                <p className="text-xs font-medium text-muted-foreground">{stat.title}</p>
                <p className="mt-2 text-3xl font-semibold tracking-tight">{stat.value}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{stat.note}</p>
              </div>
              <span className={`flex size-10 items-center justify-center rounded-xl ${stat.tone === "green" ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : stat.tone === "amber" ? "bg-amber-500/10 text-amber-700 dark:text-amber-300" : "bg-primary/10 text-primary"}`}>
                <stat.icon className="size-5" />
              </span>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">{t("recent")}</h2>
              <p className="mt-1 text-xs text-muted-foreground">{t("recentSubtitle")}</p>
            </div>
            <Button render={<Link href="/history" />} variant="ghost" size="sm" className="gap-1">
              {t("viewHistory")} <ArrowRight className="size-3.5 rtl-mirror" />
            </Button>
          </div>
          <AssignmentList assignments={assignments.slice(0, 5)} />
        </div>

        <aside className="divide-y border-y">
          <Card className="border-y-0">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm"><Sparkles className="size-4 text-primary" /> {t("snapshot")}</CardTitle>
            </CardHeader>
            <CardContent>
              {allResults.length > 0 ? (
                <>
                  <div className="flex items-end justify-between"><span className="text-2xl font-semibold">{Math.round((metCount / allResults.length) * 100)}%</span><span className="text-xs text-muted-foreground">{t("evidencedCount", { met: metCount, total: allResults.length })}</span></div>
                  <Progress value={(metCount / allResults.length) * 100} className="mt-3 h-2" />
                  <p className="mt-3 text-xs leading-5 text-muted-foreground">{t("notGrade")}</p>
                </>
              ) : (
                <p className="text-xs leading-5 text-muted-foreground">{t("snapshotEmpty")}</p>
              )}
            </CardContent>
          </Card>
          {subject && focus ? (
            <Card className="border-y-0 bg-transparent">
              <CardContent className="p-5">
                <p className="text-sm font-semibold">{t("personalized")}</p>
                <h3 className="mt-2 text-xs font-semibold text-primary">{t("focusTitle", { subject })}</h3>
                <p className="mt-2 text-xs leading-5 text-muted-foreground">{focus}</p>
                <p className="mt-4 text-xs font-semibold">{t("goals")}</p>
                {learningGoals.length ? (
                  <ul className="mt-2 space-y-1.5 text-xs text-muted-foreground">
                    {learningGoals.slice(0, 3).map((goal) => <li key={goal}>• {profileText(`goalOptions.${goal}`)}</li>)}
                  </ul>
                ) : <p className="mt-2 text-xs text-muted-foreground">{t("goalsEmpty")}</p>}
              </CardContent>
            </Card>
          ) : null}
          <Card className="border-y-0 bg-transparent">
            <CardContent className="p-5">
              <p className="text-sm font-semibold">{t("beforeUpload")}</p>
              <ul className="mt-3 space-y-2.5 text-xs leading-5 text-muted-foreground">
                <li className="flex gap-2"><span className="mt-0.5 text-primary">01</span> {t("step1")}</li>
                <li className="flex gap-2"><span className="mt-0.5 text-primary">02</span> {t("step2")}</li>
                <li className="flex gap-2"><span className="mt-0.5 text-primary">03</span> {t("step3")}</li>
              </ul>
              <p className="mt-4 border-t border-primary/10 pt-3 text-[11px] text-muted-foreground">{t("sessionStarted", { date: formatDate(session.session.createdAt, locale) })}</p>
            </CardContent>
          </Card>
        </aside>
      </section>
    </div>
  );
}

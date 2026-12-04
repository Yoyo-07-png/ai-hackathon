import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  FileCheck2,
  FileClock,
  FileText,
  ShieldCheck,
} from "lucide-react";
import { AnalyzeButton } from "@/components/analyze-button";
import { AssignmentChat } from "@/components/assignment-chat";
import { CriterionBreakdown } from "@/components/criterion-breakdown";
import { CriterionStatus } from "@/components/criterion-status";
import { DeleteAssignmentButton } from "@/components/delete-assignment-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { formatBytes, formatDate } from "@/lib/format";
import { getLocale, getTranslations } from "next-intl/server";
import { parseAchievementStatus, parseCriterionLevel, parseExtractionStatus, parseFileRole, parseMessageRole } from "@/lib/domain";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

type PageProps = { params: Promise<{ assignmentId: string }> };
const extractionMessageKeys: Record<string, string> = {
  "No selectable text was found in this PDF.": "pdfNoText",
  "No text was found in this Word document.": "wordNoText",
  "No readable slide text was found.": "slidesNoText",
  "No readable worksheet content was found.": "sheetNoText",
  "No supported source-code or text files were found in this project archive.": "archiveNoText",
  "Image text extraction is not configured. Add OCR support to analyze this file.": "ocrUnavailable",
};

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata");
  return { title: t("assignment") };
}

export default async function AssignmentPage({ params }: PageProps) {
  const [t, locale] = await Promise.all([getTranslations("assignment"), getLocale()]);
  const session = await getSession();
  if (!session) redirect("/login");
  const { assignmentId } = await params;
  const assignment = await prisma.assignment.findFirst({
    where: { id: assignmentId, userId: session.user.id },
    include: {
      files: { orderBy: { createdAt: "asc" } },
      reports: {
        orderBy: { createdAt: "desc" },
        include: { results: { include: { criterion: true }, orderBy: { criterion: { sortOrder: "asc" } } } },
      },
      messages: { orderBy: { createdAt: "asc" }, take: 30 },
      previousVersion: {
        include: {
          reports: {
            orderBy: { createdAt: "desc" },
            take: 1,
            include: { results: { include: { criterion: true } } },
          },
        },
      },
    },
  });
  if (!assignment) notFound();

  const report = assignment.reports[0];
  const previousReport = assignment.previousVersion?.reports[0];
  const readableBrief = assignment.files.some((file) => file.role === "BRIEF" && file.extractedText?.trim());
  const evidenceFiles = assignment.files.filter((file) => file.role !== "BRIEF");
  const readableEvidence =
    evidenceFiles.some((file) => file.role === "SUBMISSION" && file.extractedText?.trim()) &&
    evidenceFiles.every((file) => file.extractionStatus === "EXTRACTED" && file.extractedText?.trim());
  const readableAllBriefs = assignment.files
    .filter((file) => file.role === "BRIEF")
    .every((file) => file.extractionStatus === "EXTRACTED" && file.extractedText?.trim());
  const extractionStyles: Record<string, string> = {
    EXTRACTED: "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    UNSUPPORTED: "border-amber-500/20 bg-amber-500/10 text-amber-800 dark:text-amber-300",
    FAILED: "border-destructive/20 bg-destructive/10 text-destructive",
    PENDING: "",
  };

  return (
    <div className="mx-auto max-w-5xl space-y-7">
      <Link href="/history" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4 rtl-mirror" /> {t("all")}
      </Link>

      <section className="flex flex-col justify-between gap-5 border-y bg-muted/15 px-5 py-5 sm:flex-row sm:items-start sm:px-7 sm:py-6">
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="border-primary/15 bg-primary/[0.05] text-primary">{assignment.unitName || t("btecAssignment")}</Badge>
            <Badge variant="outline">{t("version", { number: assignment.revision })}</Badge>
            {report ? <Badge variant="outline" className="border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">{t("reviewReady")}</Badge> : <Badge variant="outline">{t("awaiting")}</Badge>}
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{assignment.title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{t("added", { date: formatDate(assignment.createdAt, locale), count: assignment.files.length })}</p>
          {assignment.previousVersion && (
            <p className="mt-2 text-xs text-muted-foreground">
              {t("revisedFrom")} <Link className="font-medium text-primary hover:underline" href={`/assignments/${assignment.previousVersion.id}`}>{assignment.previousVersion.title} · {t("version", { number: assignment.previousVersion.revision })}</Link>
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-start gap-2">
          <Button render={<Link href={`/assignments/new?revisionOf=${assignment.id}`} />} variant="outline" size="sm" className="gap-2">
            <FileClock className="size-4" /> {t("uploadRevision")}
          </Button>
          <DeleteAssignmentButton assignmentId={assignment.id} title={assignment.title} />
        </div>
      </section>

      <section className="grid divide-y xl:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)] xl:divide-x xl:divide-y-0">
        <Card className="border-y-0">
          <CardContent className="flex flex-col justify-between gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><FileCheck2 className="size-5" /></span>
              <div>
                <h2 className="font-semibold">{report ? t("readiness") : t("readyQuestion")}</h2>
                <p className="mt-1 max-w-md text-xs leading-5 text-muted-foreground">
                  {report
                    ? report.summary
                    : t("briefAnalysis")}
                </p>
                <div className="mt-3"><AnalyzeButton assignmentId={assignment.id} hasReadableBrief={readableBrief && readableAllBriefs} hasReadableEvidence={readableEvidence} hasReport={Boolean(report)} /></div>
              </div>
            </div>
            {report && (
              <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-center">
                <div className="relative flex size-[76px] items-center justify-center rounded-full border-[6px] border-primary/10">
                  <div className="absolute inset-[-6px] rounded-full border-[6px] border-primary border-r-transparent border-b-transparent" style={{ transform: `rotate(${Math.min(report.readiness, 99) * 3.6}deg)` }} />
                  <span className="text-lg font-semibold">{report.readiness}%</span>
                </div>
                <p className="text-xs text-muted-foreground">{t("criteriaEvidenced")}</p>
              </div>
            )}
          </CardContent>
          {report && <div className="border-t px-5 py-3 sm:px-6"><Progress value={report.readiness} className="h-1.5" /><p className="mt-2 text-[10px] text-muted-foreground">{t("readinessNote")}</p></div>}
        </Card>

        <Card className="border-y-0">
          <CardContent className="p-5">
            <h2 className="text-sm font-semibold">{t("files")}</h2>
            <ul className="mt-3 space-y-2.5">
              {assignment.files.map((file) => (
                <li key={file.id} className="flex items-start gap-2.5">
                  <FileText className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium">{file.originalName}</span>
                    <span className="mt-1 block text-[10px] text-muted-foreground">{t(`fileRoles.${parseFileRole(file.role)}`)} · {formatBytes(file.sizeBytes)}</span>
                  </span>
                  <Badge variant="outline" className={`max-w-[118px] whitespace-normal text-center text-[9px] ${extractionStyles[file.extractionStatus]}`}>
                    {t(`extraction.${parseExtractionStatus(file.extractionStatus)}`)}
                  </Badge>
                </li>
              ))}
            </ul>
            {assignment.files.some((file) => file.extractionMessage) && (
              <div className="mt-4 border-t pt-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{t("extractionNotes")}</p>
                {assignment.files.filter((file) => file.extractionMessage).map((file) => (
                  <p key={file.id} className="mt-1 text-[11px] leading-5 text-muted-foreground"><span className="font-medium text-foreground">{file.originalName}:</span> {t(`extractionMessages.${extractionMessageKeys[file.extractionMessage ?? ""] ?? "failed"}`)}</p>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      {previousReport && report && (
        <section className="border-y border-primary/15 bg-primary/[0.025] px-5 py-5">
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><ArrowRight className="size-4" /></span>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold">{t("revisionComparison")}</h2>
              <p className="mt-1 text-xs text-muted-foreground">{t("compareVersion", { number: assignment.previousVersion?.revision ?? 1 })}</p>
              <div className="mt-4 divide-y">
                {report.results.map((result) => {
                  const old = previousReport.results.find((item) => item.criterion.identifier.toLowerCase() === result.criterion.identifier.toLowerCase());
                  return old ? (
                    <div key={result.id} className="flex items-center justify-between gap-3 py-2">
                      <span className="text-xs"><strong>{result.criterion.identifier}</strong> · {result.criterion.description}</span>
                      <span className="flex shrink-0 items-center gap-1 text-[10px] text-muted-foreground"><CriterionStatus status={parseAchievementStatus(old.status)} /><ArrowRight className="size-3" /><CriterionStatus status={parseAchievementStatus(result.status)} /></span>
                    </div>
                  ) : null;
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {report ? (
        <CriterionBreakdown
          results={report.results.map((result) => ({
            ...result,
            status: parseAchievementStatus(result.status),
            criterion: {
              ...result.criterion,
              level: parseCriterionLevel(result.criterion.level),
            },
          }))}
        />
      ) : (
        <div className="border-y border-dashed px-6 py-10 text-center">
          <span className="mx-auto flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground"><FileCheck2 className="size-5" /></span>
          <h2 className="mt-4 font-semibold">{t("reportEmptyTitle")}</h2>
          <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-muted-foreground">{t("reportEmptyText")}</p>
        </div>
      )}

      <AssignmentChat
        assignmentId={assignment.id}
        initialMessages={assignment.messages.map((message) => ({
          id: message.id,
          role: parseMessageRole(message.role),
          content: message.content,
          createdAt: message.createdAt,
        }))}
      />
      <div className="flex items-start gap-2 border-t bg-muted/20 px-3.5 py-3.5 text-xs leading-5 text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
        {t("advisory")}
      </div>
    </div>
  );
}

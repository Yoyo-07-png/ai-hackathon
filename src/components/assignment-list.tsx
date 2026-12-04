import Link from "next/link";
import { ArrowRight, Clock3, FileText } from "lucide-react";
import { formatDate } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DeleteAssignmentButton } from "@/components/delete-assignment-button";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getLocale, getTranslations } from "next-intl/server";

type AssignmentRow = {
  id: string;
  title: string;
  unitName: string | null;
  revision: number;
  status: string;
  updatedAt: Date;
  files: { id: string; extractionStatus: string }[];
  reports: { readiness: number; results: { status: string }[]; createdAt: Date }[];
};

export async function AssignmentList({ assignments }: { assignments: AssignmentRow[] }) {
  const [t, locale] = await Promise.all([
    getTranslations("assignmentList"),
    getLocale(),
  ]);
  if (assignments.length === 0) {
    return (
      <div className="flex flex-col items-center border-y border-dashed px-6 py-12 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground"><FileText className="size-5" /></span>
        <h3 className="mt-4 font-semibold">{t("emptyTitle")}</h3>
        <p className="mt-1 max-w-sm text-sm leading-6 text-muted-foreground">{t("emptyText")}</p>
        <Button render={<Link href="/assignments/new" />} className="mt-5">{t("createReview")} <ArrowRight className="ms-2 size-4 rtl-mirror" /></Button>
      </div>
    );
  }

  return (
    <>
      <div className="hidden overflow-hidden border-y md:block">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <TableHead>{t("assignment")}</TableHead>
              <TableHead>{t("updated")}</TableHead>
              <TableHead>{t("reviewStatus")}</TableHead>
              <TableHead>{t("readiness")}</TableHead>
              <TableHead><span className="sr-only">{t("actions")}</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {assignments.map((assignment) => {
              const report = assignment.reports[0];
              const met = report?.results.filter((result) => result.status === "MET").length ?? 0;
              const extractionPending = assignment.files.some((file) => file.extractionStatus === "PENDING");
              return (
                <TableRow key={assignment.id}>
                  <TableCell>
                    <Link href={`/assignments/${assignment.id}`} className="flex min-w-0 items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/[0.07] text-primary"><FileText className="size-4" /></span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold">{assignment.title}</span>
                        <span className="mt-1 block truncate text-xs text-muted-foreground">{assignment.unitName || t("btecAssignment")} · {t("version", { number: assignment.revision })}</span>
                      </span>
                    </Link>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{formatDate(assignment.updatedAt, locale)}</TableCell>
                  <TableCell>
                    {report ? <Badge variant="outline" className="border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">{t("reviewed", { met, total: report.results.length })}</Badge>
                      : assignment.status === "FAILED" ? <Badge variant="outline" className="border-destructive/20 bg-destructive/10 text-destructive">{t("failed")}</Badge>
                        : <Badge variant="outline">{extractionPending ? t("extracting") : t("ready")}</Badge>}
                  </TableCell>
                  <TableCell>
                    {report ? <div className="flex items-center gap-2"><Progress value={report.readiness} className="h-1.5 w-16" /><span className="text-xs font-medium">{report.readiness}%</span></div> : <span className="text-xs text-muted-foreground">—</span>}
                  </TableCell>
                  <TableCell className="text-end">
                    <div className="flex justify-end gap-1">
                      <Button render={<Link href={`/assignments/${assignment.id}`} />} variant="ghost" size="icon-sm" aria-label={t("open", { title: assignment.title })}><ArrowRight className="size-4 rtl-mirror" /></Button>
                      <DeleteAssignmentButton assignmentId={assignment.id} title={assignment.title} />
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      <div className="space-y-3 md:hidden">
        {assignments.map((assignment) => {
          const report = assignment.reports[0];
          const met = report?.results.filter((result) => result.status === "MET").length ?? 0;
          const extractionPending = assignment.files.some((file) => file.extractionStatus === "PENDING");
          return (
            <article key={assignment.id} className="border-b py-4 last:border-b-0">
              <Link href={`/assignments/${assignment.id}`} className="flex min-w-0 items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/[0.07] text-primary"><FileText className="size-4" /></span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{assignment.title}</span>
                  <span className="mt-1 block truncate text-xs text-muted-foreground">{assignment.unitName || t("btecAssignment")} · {t("version", { number: assignment.revision })}</span>
                </span>
              </Link>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><Clock3 className="size-3.5" />{formatDate(assignment.updatedAt, locale)}</span>
                {report ? <Badge variant="outline" className="border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">{t("reviewed", { met, total: report.results.length })}</Badge>
                  : assignment.status === "FAILED" ? <Badge variant="outline" className="border-destructive/20 bg-destructive/10 text-destructive">{t("failed")}</Badge>
                    : <Badge variant="outline">{extractionPending ? t("extracting") : t("ready")}</Badge>}
              </div>
              <div className="mt-3 flex items-center justify-between">
                {report ? <><Progress value={report.readiness} className="h-1.5 w-16" /><span className="text-xs font-medium">{report.readiness}%</span></> : <span className="text-xs text-muted-foreground">—</span>}
                <span className="flex items-center gap-1">
                <Button render={<Link href={`/assignments/${assignment.id}`} />} variant="ghost" size="icon-sm" aria-label={t("open", { title: assignment.title })}>
                  <ArrowRight className="size-4 rtl-mirror" />
                </Button>
                <DeleteAssignmentButton assignmentId={assignment.id} title={assignment.title} />
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}

"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { AlertCircle, CheckCircle2, ChevronDown, CircleDashed, Target } from "lucide-react";
import { CriterionStatus } from "@/components/criterion-status";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AchievementStatus, CriterionLevel } from "@/lib/domain";

type CriterionResult = {
  id: string;
  status: AchievementStatus;
  evidence: string;
  explanation: string;
  missingRequirements: string;
  suggestions: string;
  reference: string | null;
  criterion: {
    identifier: string;
    description: string;
    level: CriterionLevel;
  };
};

const statusIcons = {
  MET: CheckCircle2,
  PARTIALLY_MET: AlertCircle,
  NOT_MET: Target,
  UNABLE_TO_VERIFY: CircleDashed,
} as const;

export function CriterionBreakdown({ results }: { results: CriterionResult[] }) {
  const t = useTranslations("criteria");
  const counts = useMemo(
    () => ({
      PASS: results.filter((result) => result.criterion.level === "PASS").length,
      MERIT: results.filter((result) => result.criterion.level === "MERIT").length,
      DISTINCTION: results.filter((result) => result.criterion.level === "DISTINCTION").length,
    }),
    [results],
  );
  const [level, setLevel] = useState("ALL");
  const shown = results.filter((result) => level === "ALL" || result.criterion.level === level);

  return (
    <section className="border-y">
      <div className="flex flex-col gap-4 border-b p-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-base font-semibold">{t("title")}</h2>
          <p className="mt-1 text-xs text-muted-foreground">{t("subtitle")}</p>
        </div>
        <Tabs value={level} onValueChange={(value) => setLevel(value || "ALL")}>
          <TabsList className="w-full sm:w-auto">
            <TabsTrigger value="ALL">{t("all", { count: results.length })}</TabsTrigger>
            <TabsTrigger value="PASS">P {counts.PASS}</TabsTrigger>
            <TabsTrigger value="MERIT">M {counts.MERIT}</TabsTrigger>
            <TabsTrigger value="DISTINCTION">D {counts.DISTINCTION}</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      <div className="divide-y">
        {shown.map((result) => {
          const Icon = statusIcons[result.status];
          return (
            <details key={result.id} className="group">
              <summary className="flex cursor-pointer list-none items-start gap-3 px-4 py-4 marker:hidden transition-colors hover:bg-muted/20 sm:items-center sm:px-5 [&::-webkit-details-marker]:hidden">
                <span className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg ${result.status === "MET" ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : result.status === "PARTIALLY_MET" ? "bg-amber-500/10 text-amber-700 dark:text-amber-300" : "bg-muted text-muted-foreground"}`}>
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold">{result.criterion.identifier}</span>
                    <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">{t(`level.${result.criterion.level}`)}</span>
                    <span className="sm:hidden"><CriterionStatus status={result.status} /></span>
                  </span>
                  <span className="mt-1 block text-sm leading-5 text-muted-foreground">{result.criterion.description}</span>
                </span>
                <span className="hidden shrink-0 sm:block"><CriterionStatus status={result.status} /></span>
                <ChevronDown className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
              </summary>
              <div className="grid gap-4 bg-muted/20 px-4 pb-5 ps-16 sm:grid-cols-2 sm:px-6 sm:ps-[4.5rem]">
                <div className="space-y-4">
                  <div>
                    <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">{t("why")}</p>
                    <p className="text-sm leading-6">{result.explanation}</p>
                  </div>
                  <div>
                    <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">{t("evidence")}</p>
                    {result.evidence ? (
                      <blockquote className="border-s-2 border-emerald-500/50 ps-3 text-sm italic leading-6 text-muted-foreground">“{result.evidence}”</blockquote>
                    ) : (
                      <p className="text-sm text-muted-foreground">{t("noEvidence")}</p>
                    )}
                    {result.reference ? <p className="mt-2 text-xs text-muted-foreground">{t("reference", { reference: result.reference })}</p> : null}
                  </div>
                </div>
                <div className="space-y-4">
                  {result.missingRequirements && (
                    <div>
                      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">{t("missing")}</p>
                      <p className="text-sm leading-6">{result.missingRequirements}</p>
                    </div>
                  )}
                  {result.suggestions && (
                    <div>
                      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.13em] text-primary">{t("nextStep")}</p>
                      <p className="text-sm leading-6">{result.suggestions}</p>
                    </div>
                  )}
                </div>
              </div>
            </details>
          );
        })}
      </div>
    </section>
  );
}

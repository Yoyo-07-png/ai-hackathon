"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import type { AchievementStatus } from "@/lib/domain";

const styles = {
  MET: "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  PARTIALLY_MET: "border-amber-500/20 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  NOT_MET: "border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  UNABLE_TO_VERIFY: "border-slate-500/20 bg-slate-500/10 text-slate-700 dark:text-slate-300",
} as const;

export function CriterionStatus({ status }: { status: AchievementStatus }) {
  const t = useTranslations("criteria.status");
  return <Badge variant="outline" className={`font-medium ${styles[status]}`}>{t(status)}</Badge>;
}

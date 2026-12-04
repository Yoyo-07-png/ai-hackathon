"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { FileSearch, LoaderCircle, RefreshCw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function AnalyzeButton({
  assignmentId,
  hasReadableBrief,
  hasReadableEvidence,
  hasReport,
}: {
  assignmentId: string;
  hasReadableBrief: boolean;
  hasReadableEvidence: boolean;
  hasReport: boolean;
}) {
  const router = useRouter();
  const t = useTranslations("analysis");
  const [busy, setBusy] = useState(false);

  async function analyze() {
    setBusy(true);
    try {
      const response = await fetch(`/api/assignments/${assignmentId}/analyze`, { method: "POST" });
      const result = (await response.json()) as { error?: string; reportId?: string };
      if (!response.ok) throw new Error(result.error || t("failed"));
      toast.success(t("ready"));
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("failed"));
    } finally {
      setBusy(false);
    }
  }

  const canAnalyze = hasReadableBrief && hasReadableEvidence;
  return (
    <div className="flex flex-col items-start gap-2">
      <Button onClick={analyze} disabled={busy || !canAnalyze} className="gap-2">
        {busy ? <LoaderCircle className="size-4 animate-spin" /> : hasReport ? <RefreshCw className="size-4" /> : <Sparkles className="size-4" />}
        {busy ? t("reviewing") : hasReport ? t("again") : t("analyze")}
      </Button>
      {!canAnalyze && (
        <p className="flex max-w-md items-start gap-1.5 text-xs leading-5 text-amber-700 dark:text-amber-300">
          <FileSearch className="mt-0.5 size-3.5 shrink-0" />
          {t("readableRequired")}
        </p>
      )}
    </div>
  );
}

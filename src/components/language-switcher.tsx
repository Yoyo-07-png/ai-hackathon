"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Languages } from "lucide-react";
import type { Locale } from "@/i18n/config";

export function LanguageSwitcher() {
  const locale = useLocale() as Locale;
  const t = useTranslations("common");
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function changeLanguage(nextLocale: Locale) {
    if (nextLocale === locale || busy) return;
    setBusy(true);
    try {
      const response = await fetch("/api/locale", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale: nextLocale }),
      });
      if (!response.ok) throw new Error("Language could not be saved.");
      router.refresh();
    } catch {
      toast.error(t("unknownError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <label className="inline-flex items-center gap-1.5 border bg-background px-2.5 py-1.5 text-xs">
      <Languages aria-hidden="true" className="size-3.5 text-muted-foreground" />
      <span className="sr-only sm:not-sr-only sm:inline">{t("language.label")}</span>
      <select
        aria-label={t("language.label")}
        value={locale}
        disabled={busy}
        onChange={(event) => void changeLanguage(event.target.value as Locale)}
        className="cursor-pointer bg-transparent font-medium outline-none"
      >
        <option value="en">{t("language.en")}</option>
        <option value="ar">{t("language.ar")}</option>
      </select>
    </label>
  );
}

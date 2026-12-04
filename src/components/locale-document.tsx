"use client";

import { useLayoutEffect } from "react";
import type { Locale } from "@/i18n/config";

export function LocaleDocument({ locale }: { locale: Locale }) {
  useLayoutEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  }, [locale]);

  return null;
}

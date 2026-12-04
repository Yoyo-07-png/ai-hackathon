import Link from "next/link";
import { ArrowLeft, FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getTranslations } from "next-intl/server";

export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground"><FileQuestion className="size-5" /></span>
      <h1 className="mt-4 text-xl font-semibold">{t("title")}</h1>
      <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{t("text")}</p>
      <Button render={<Link href="/dashboard" />} variant="outline" className="mt-5 gap-2"><ArrowLeft className="size-4 rtl-mirror" /> {t("back")}</Button>
    </main>
  );
}

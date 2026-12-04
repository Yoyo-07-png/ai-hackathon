import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { LanguageSwitcher } from "@/components/language-switcher";
import { SettingsForm } from "@/components/settings-form";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { profileResponseSelect, serializeStudentProfile } from "@/lib/profile";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata");
  return { title: t("settings") };
}

export default async function SettingsPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  const profile = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: profileResponseSelect,
  });
  if (!profile) redirect("/login");

  const t = await getTranslations("settings");
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h2 className="text-3xl font-semibold tracking-tight">{t("title")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{t("description")}</p>
      </header>
      <section className="border-y py-5 sm:py-7">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h3 className="text-base font-semibold">{t("interfaceLanguage")}</h3>
          <LanguageSwitcher />
        </div>
        <SettingsForm profile={serializeStudentProfile(profile)} />
      </section>
    </div>
  );
}

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { LanguageSwitcher } from "@/components/language-switcher";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations("auth");
  return (
    <main className="relative grid min-h-screen lg:grid-cols-[1fr_0.85fr]">
      <div className="absolute end-5 top-5 z-20"><LanguageSwitcher /></div>
      <section className="flex items-center justify-center px-6 py-10 sm:px-10 lg:px-16">
        {children}
      </section>
      <aside className="relative hidden overflow-hidden bg-[#211b43] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -end-36 -top-32 size-[520px] rounded-full border border-white/10" />
        <div className="absolute -end-8 -top-4 size-[300px] rounded-full border border-white/10" />
        <Link href="/" className="relative z-10 inline-flex w-fit items-center gap-2 text-sm text-white/70 hover:text-white">
          <ArrowLeft className="size-4" />
          {t("backHome")}
        </Link>
        <div className="relative z-10 max-w-md">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-violet-200">{t("eyebrow")}</p>
          <h2 className="text-4xl font-semibold leading-tight tracking-tight">
            {t("headline")}
          </h2>
          <p className="mt-5 max-w-sm text-base leading-7 text-white/65">
            {t("description")}
          </p>
          <div className="mt-9 flex items-center gap-3 border-y border-white/15 py-4">
            <span className="flex size-9 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300">✓</span>
            <div>
              <p className="text-sm font-medium">{t("grounded")}</p>
              <p className="mt-1 text-xs text-white/55">{t("noGrades")}</p>
            </div>
          </div>
        </div>
        <p className="relative z-10 text-xs text-white/40">{t("jordan")}</p>
      </aside>
    </main>
  );
}

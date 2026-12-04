"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpenCheck, CircleHelp, ClipboardCheck, LayoutDashboard, Plus, Settings, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function AppSidebar() {
  const currentPath = usePathname();
  const t = useTranslations("nav");
  const links = [
    { href: "/dashboard", label: t("overview"), icon: LayoutDashboard },
    { href: "/history", label: t("assignments"), icon: ClipboardCheck },
    { href: "/settings", label: t("settings"), icon: Settings },
  ];
  return (
    <aside className="hidden w-[248px] shrink-0 border-e border-border/70 bg-card/70 px-4 py-6 lg:flex lg:flex-col">
      <Link href="/dashboard" className="mb-9 flex items-center gap-3 px-2">
        <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <BookOpenCheck className="size-5" />
        </span>
        <span className="leading-tight">
          <span className="block text-sm font-bold tracking-tight">{t("brandShort")}</span>
          <span className="mt-1 block text-[11px] text-muted-foreground">{t("companion")}</span>
        </span>
      </Link>

      <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        {t("workspace")}
      </div>
      <nav className="space-y-1">
        {links.map(({ href, label, icon: Icon }) => {
          const active = href === "/dashboard" ? currentPath === href : currentPath.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon className="size-4" />
              {label}
            </Link>
          );
        })}
      </nav>

      <Button render={<Link href="/assignments/new" />} className="mt-5 w-full justify-start gap-2">
          <Plus className="size-4" />
          {t("newReview")}
      </Button>

      <div className="mt-auto border-t border-primary/15 px-3 pt-5">
        <div className="mb-2 flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Sparkles className="size-4" />
        </div>
        <p className="text-sm font-semibold">{t("evidenceFirst")}</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          {t("evidenceNote")}
        </p>
        <Link href="/" className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary">
          <CircleHelp className="size-3.5" />
          {t("howItWorks")}
        </Link>
      </div>
    </aside>
  );
}

"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { BookOpenCheck, ClipboardCheck, LayoutDashboard, LogOut, Menu, Plus, Settings } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function WorkspaceHeader({ name, email }: { name: string; email: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const t = useTranslations("nav");
  const title = pathname === "/dashboard"
    ? t("overview")
    : pathname.startsWith("/history")
      ? t("assignments")
      : pathname.startsWith("/settings")
        ? t("settings")
      : pathname.startsWith("/assignments/new")
        ? t("titles.newAssignment")
        : t("titles.assignment");

  async function signOut() {
    const result = await authClient.signOut();
    if (result.error) {
      toast.error(t("signOutFailed"));
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-border/70 bg-background/85 px-4 backdrop-blur-md sm:px-7">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="flex items-center gap-2 lg:hidden">
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <BookOpenCheck className="size-4" />
          </span>
        </Link>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">{t("workspace")}</p>
          <h1 className="text-sm font-semibold sm:text-base">{title}</h1>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Button render={<Link href="/assignments/new" />} size="sm" className="hidden gap-2 sm:inline-flex">
            <Plus className="size-4" />
            {t("newReview")}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={t("menuLabel")} className="lg:hidden" />}>
            <Menu className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-52">
            <DropdownMenuItem render={<Link href="/dashboard" />}>
              <LayoutDashboard className="me-2 size-4" /> {t("overview")}
            </DropdownMenuItem>
            <DropdownMenuItem render={<Link href="/history" />}>
              <ClipboardCheck className="me-2 size-4" /> {t("assignments")}
            </DropdownMenuItem>
            <DropdownMenuItem render={<Link href="/assignments/new" />}>
              <Plus className="me-2 size-4" /> {t("newReview")}
            </DropdownMenuItem>
            <DropdownMenuItem render={<Link href="/settings" />}>
              <Settings className="me-2 size-4" /> {t("settings")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <LanguageSwitcher />
        <ThemeToggle />
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={t("accountLabel")} className="rounded-full" />}>
              <span className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                {(name || email).slice(0, 1).toUpperCase()}
              </span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <span className="block truncate">{name}</span>
              <span className="mt-0.5 block truncate text-xs font-normal text-muted-foreground">{email}</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={signOut}>
              <LogOut className="me-2 size-4" />
              {t("signOut")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

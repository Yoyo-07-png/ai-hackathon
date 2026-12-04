"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, BookOpenCheck, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const isRegister = mode === "register";
  const t = useTranslations("auth");
  const common = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password.length < 10) {
      toast.error(t("shortPassword"));
      return;
    }
    setBusy(true);
    try {
      const result = isRegister
        ? await authClient.signUp.email({ name: name.trim(), email: email.trim(), password })
        : await authClient.signIn.email({ email: email.trim(), password });
      if (result.error) {
        toast.error(t("failed"));
        return;
      }
      if (isRegister) {
        const savedLanguage = await fetch("/api/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ preferredLanguage: locale, feedbackLanguage: locale }),
        });
        if (!savedLanguage.ok) {
          toast.error(t("serviceUnavailable"));
          return;
        }
      }
      const profileResponse = await fetch("/api/profile");
      if (!profileResponse.ok) throw new Error(t("serviceUnavailable"));
      const profile = (await profileResponse.json()) as { preferredLanguage: string; onboardingCompleted: boolean };
      const localeResponse = await fetch("/api/locale", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale: profile.preferredLanguage }),
      });
      if (!localeResponse.ok) throw new Error(t("serviceUnavailable"));
      router.push(profile.onboardingCompleted ? "/dashboard" : "/onboarding");
      router.refresh();
    } catch {
      toast.error(t("serviceUnavailable"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="w-full max-w-[410px]">
      <Link href="/" className="mb-9 inline-flex items-center gap-2.5">
        <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <BookOpenCheck className="size-5" />
        </span>
        <span className="text-sm font-bold tracking-tight">{common("brand")}</span>
      </Link>
      <h1 className="text-3xl font-semibold tracking-tight">
        {isRegister ? t("registerTitle") : t("loginTitle")}
      </h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        {isRegister ? t("registerDescription") : t("loginDescription")}
      </p>

      <form onSubmit={submit} className="mt-8 space-y-5">
        {isRegister && (
          <div className="space-y-2">
            <Label htmlFor="name">{t("name")}</Label>
            <Input
              id="name"
              autoComplete="name"
              placeholder={t("namePlaceholder")}
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              maxLength={100}
            />
          </div>
        )}
        <div className="space-y-2">
          <Label htmlFor="email">{t("email")}</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder={t("emailPlaceholder")}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            maxLength={254}
          />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">{t("password")}</Label>
            <span className="text-[11px] text-muted-foreground">{t("passwordHint")}</span>
          </div>
          <Input
            id="password"
            type="password"
            autoComplete={isRegister ? "new-password" : "current-password"}
            placeholder={t("passwordPlaceholder")}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={10}
            maxLength={128}
            required
          />
        </div>
        <Button type="submit" className="h-11 w-full gap-2" disabled={busy}>
          {busy ? <LoaderCircle className="size-4 animate-spin" /> : null}
          {isRegister ? t("createAccount") : t("signIn")}
          {!busy ? <ArrowRight className="size-4 rtl-mirror" /> : null}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        {isRegister ? t("alreadyMember") : t("newHere")}{" "}
        <Link
          href={isRegister ? "/login" : "/register"}
          className="font-semibold text-primary underline-offset-4 hover:underline"
        >
          {isRegister ? t("signIn") : t("createAccountLink")}
        </Link>
      </p>
      <p className="mt-8 border-t pt-5 text-xs leading-5 text-muted-foreground">
        {t("advisory")}
      </p>
    </div>
  );
}

import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata");
  return { title: t("register") };
}

export default function RegisterPage() {
  return <AuthForm mode="register" />;
}

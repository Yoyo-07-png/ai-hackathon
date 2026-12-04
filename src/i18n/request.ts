import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import ar from "../../messages/ar.json";
import en from "../../messages/en.json";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isLocale } from "@/i18n/config";

export default getRequestConfig(async () => {
  const requestHeaders = await headers();
  const session = await auth.api.getSession({ headers: requestHeaders });
  const preference = session
    ? await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { preferredLanguage: true },
      })
    : null;
  const selected = (await cookies()).get("NEXT_LOCALE")?.value;
  const locale = isLocale(preference?.preferredLanguage)
    ? preference.preferredLanguage
    : isLocale(selected)
      ? selected
      : "en";

  return {
    locale,
    messages: locale === "ar" ? ar : en,
  };
});

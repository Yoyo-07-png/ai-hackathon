import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";

const localeSchema = z.object({ locale: z.enum(["en", "ar"]) });

export async function POST(request: Request) {
  const input = localeSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ errorCode: "UNSUPPORTED_LANGUAGE" }, { status: 400 });

  const session = await getSession();
  if (session) {
    await prisma.user.update({
      where: { id: session.user.id },
      data: { preferredLanguage: input.data.locale },
      select: { id: true },
    });
  }

  const response = NextResponse.json({ locale: input.data.locale });
  response.cookies.set("NEXT_LOCALE", input.data.locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
  return response;
}

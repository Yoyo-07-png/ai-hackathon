import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, FileUp, ShieldCheck } from "lucide-react";
import { UploadForm } from "@/components/upload-form";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata");
  return { title: t("newAssignment") };
}

export default async function NewAssignmentPage({
  searchParams,
}: {
  searchParams: Promise<{ revisionOf?: string }>;
}) {
  const t = await getTranslations("newAssignment");
  const session = await getSession();
  if (!session) redirect("/login");
  const { revisionOf } = await searchParams;
  const previous = revisionOf
    ? await prisma.assignment.findFirst({
        where: { id: revisionOf, userId: session.user.id },
        select: { id: true, title: true },
      })
    : null;
  if (revisionOf && !previous) notFound();

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/dashboard" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4 rtl-mirror" /> {t("back")}
      </Link>
      <div className="mb-8">
        <div className="mb-4 flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <FileUp className="size-5" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">{previous ? t("newVersion") : t("startReview")}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">{previous ? t("revisionTitle") : t("newTitle")}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          {previous
            ? t("revisionDescription", { title: previous.title })
            : t("newDescription")}
        </p>
      </div>
      <UploadForm revisionOf={previous?.id} initialTitle={previous?.title || ""} />
      <div className="mt-8 flex items-start gap-3 border-t bg-muted/20 py-4">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
        <p className="text-xs leading-5 text-muted-foreground">{t("privacy")}</p>
      </div>
    </div>
  );
}

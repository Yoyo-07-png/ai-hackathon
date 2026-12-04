import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Clock3 } from "lucide-react";
import { AssignmentList } from "@/components/assignment-list";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata");
  return { title: t("history") };
}

export default async function HistoryPage() {
  const t = await getTranslations("history");
  const session = await getSession();
  if (!session) redirect("/login");
  const assignments = await prisma.assignment.findMany({
    where: { userId: session.user.id },
    orderBy: { updatedAt: "desc" },
    include: {
      files: { select: { id: true, extractionStatus: true } },
      reports: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: { results: { select: { status: true } } },
      },
    },
  });

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 text-xs font-medium text-muted-foreground"><Clock3 className="size-3.5" /> {t("eyebrow")}</div>
          <h2 className="text-3xl font-semibold tracking-tight">{t("title")}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{t("description")}</p>
        </div>
        <Button render={<Link href="/assignments/new" />}>{t("newReview")} <ArrowRight className="ms-2 size-4 rtl-mirror" /></Button>
      </div>
      <AssignmentList assignments={assignments} />
    </div>
  );
}

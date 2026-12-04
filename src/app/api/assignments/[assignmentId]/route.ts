import { NextResponse } from "next/server";
import { getTranslations } from "next-intl/server";
import { getAuthenticatedUserId } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { removeStoredFile } from "@/lib/uploads";

type RouteContext = { params: Promise<{ assignmentId: string }> };

export async function DELETE(_request: Request, { params }: RouteContext) {
  const t = await getTranslations("api");
  const userId = await getAuthenticatedUserId();
  if (!userId) return NextResponse.json({ error: t("authRequired") }, { status: 401 });
  const { assignmentId } = await params;
  const assignment = await prisma.assignment.findFirst({
    where: { id: assignmentId, userId },
    include: { files: { select: { storagePath: true } } },
  });
  if (!assignment) return NextResponse.json({ error: t("assignmentNotFound") }, { status: 404 });

  await prisma.assignment.delete({ where: { id: assignment.id } });
  const cleanup = await Promise.allSettled(
    assignment.files.map((file) => removeStoredFile(file.storagePath)),
  );
  const cleanupFailures = cleanup.filter((result) => result.status === "rejected");
  if (cleanupFailures.length > 0) {
    console.error(`Deleted assignment ${assignmentId}, but ${cleanupFailures.length} stored file(s) could not be removed.`);
    return NextResponse.json(
      { error: t("deleteStorageFailed") },
      { status: 500 },
    );
  }
  return NextResponse.json({ deleted: true });
}

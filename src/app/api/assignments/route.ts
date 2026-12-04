import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getTranslations } from "next-intl/server";
import { getAuthenticatedUserId } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import {
  extractDocument,
  isAllowedExtension,
  MAX_FILE_BYTES,
  MAX_FILES,
  MAX_TOTAL_BYTES,
  persistUpload,
  removeStoredFile,
  validateFileSignature,
  type ParsedUpload,
} from "@/lib/uploads";
import { assignmentInputSchema } from "@/lib/validators";

const roleFields = ["brief", "submission", "supporting"] as const;
const roleMap = {
  brief: "BRIEF",
  submission: "SUBMISSION",
  supporting: "SUPPORTING",
} as const;

export async function POST(request: Request) {
  const t = await getTranslations("api");
  const userId = await getAuthenticatedUserId();
  if (!userId) return NextResponse.json({ errorCode: "AUTH_REQUIRED" }, { status: 401 });

  try {
    const formData = await request.formData();
    const fields = assignmentInputSchema.safeParse({
      title: formData.get("title"),
      unitName: formData.get("unitName") || undefined,
      revisionOf: formData.get("revisionOf") || undefined,
    });
    if (!fields.success) {
      return NextResponse.json({ errorCode: "INVALID_UPLOAD" }, { status: 400 });
    }

    const files: ParsedUpload[] = [];
    for (const field of roleFields) {
      for (const entry of formData.getAll(field)) {
        if (typeof entry === "string" || entry.size === 0) continue;
        const extension = entry.name.split(".").pop()?.toLowerCase() || "";
        if (!isAllowedExtension(extension)) {
          return NextResponse.json(
            { errorCode: "UNSUPPORTED_FILE", filename: entry.name },
            { status: 400 },
          );
        }
        const limit = extension === "zip" ? 25 * 1024 * 1024 : MAX_FILE_BYTES;
        if (entry.size > limit) {
          return NextResponse.json(
            { errorCode: "FILE_TOO_LARGE", filename: entry.name, limit: Math.round(limit / 1024 / 1024) },
            { status: 413 },
          );
        }
        const buffer = Buffer.from(await entry.arrayBuffer());
        if (!validateFileSignature(extension, buffer)) {
          return NextResponse.json(
            { errorCode: "INVALID_FILE", filename: entry.name },
            { status: 400 },
          );
        }
        files.push({
          originalName: entry.name.slice(0, 240),
          extension,
          mimeType: entry.type || "application/octet-stream",
          sizeBytes: entry.size,
          role: roleMap[field],
          buffer,
        });
      }
    }

    if (files.length > MAX_FILES) {
      return NextResponse.json(
        { errorCode: "TOO_MANY_FILES", count: MAX_FILES },
        { status: 400 },
      );
    }
    if (files.reduce((sum, file) => sum + file.sizeBytes, 0) > MAX_TOTAL_BYTES) {
      return NextResponse.json(
        { errorCode: "TOTAL_TOO_LARGE" },
        { status: 413 },
      );
    }
    if (!files.some((file) => file.role === "BRIEF")) {
      return NextResponse.json({ errorCode: "BRIEF_REQUIRED" }, { status: 400 });
    }
    if (!files.some((file) => file.role === "SUBMISSION")) {
      return NextResponse.json({ errorCode: "SUBMISSION_REQUIRED" }, { status: 400 });
    }

    let revision = 1;
    let previousVersionId: string | null = null;
    let seriesId: string | null = null;
    if (fields.data.revisionOf) {
      const previous = await prisma.assignment.findFirst({
        where: { id: fields.data.revisionOf, userId },
        select: { id: true, seriesId: true },
      });
      if (!previous) {
        return NextResponse.json({ errorCode: "REVISION_NOT_FOUND" }, { status: 404 });
      }
      const latestRevision = await prisma.assignment.aggregate({
        where: { seriesId: previous.seriesId },
        _max: { revision: true },
      });
      revision = (latestRevision._max.revision || 0) + 1;
      seriesId = previous.seriesId;
      previousVersionId = previous.id;
    }

    const id = `asg_${randomUUID().replace(/-/g, "")}`;
    const storedPaths: string[] = [];
    try {
      const stored = [];
      for (const file of files) {
        const storagePath = await persistUpload(id, file);
        storedPaths.push(storagePath);
        const extracted = await extractDocument(file.extension, file.buffer);
        stored.push({
          originalName: file.originalName,
          storagePath,
          mimeType: file.mimeType,
          extension: file.extension,
          sizeBytes: file.sizeBytes,
          role: file.role,
          extractionStatus: extracted.status,
          extractedText: extracted.text,
          extractionMessage: extracted.message,
          pageCount: extracted.pageCount,
        });
      }
      const assignment = await prisma.assignment.create({
        data: {
          id,
          userId,
          seriesId: seriesId || id,
          title: fields.data.title,
          unitName: fields.data.unitName || null,
          revision,
          previousVersionId,
          files: { create: stored },
        },
        select: { id: true },
      });
      return NextResponse.json({ assignmentId: assignment.id }, { status: 201 });
    } catch (error) {
      await Promise.all(storedPaths.map(removeStoredFile));
      throw error;
    }
  } catch (error) {
    console.error("Assignment upload failed:", error);
    return NextResponse.json(
      { error: t("uploadFailed") },
      { status: 500 },
    );
  }
}

import { NextResponse } from "next/server";
import { getTranslations } from "next-intl/server";
import { getAuthenticatedUserId } from "@/lib/api-auth";
import {
  AI_BRIEF_CHAR_LIMIT,
  AI_EVIDENCE_CHAR_LIMIT,
  analyzeEvidence,
  configuredAIModel,
  isAIConfigured,
} from "@/lib/ai";
import { prisma } from "@/lib/prisma";
import { parseLearningGoals } from "@/lib/profile";

type RouteContext = { params: Promise<{ assignmentId: string }> };

export async function POST(_request: Request, { params }: RouteContext) {
  const t = await getTranslations("api");
  const userId = await getAuthenticatedUserId();
  if (!userId) return NextResponse.json({ error: t("authRequired") }, { status: 401 });

  const { assignmentId } = await params;
  const assignment = await prisma.assignment.findFirst({
    where: { id: assignmentId, userId },
    include: { files: true },
  });
  if (!assignment) return NextResponse.json({ error: t("assignmentNotFound") }, { status: 404 });
  const student = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      qualification: true,
      specialization: true,
      customSpecialization: true,
      studyYear: true,
      feedbackLanguage: true,
      learningGoals: true,
    },
  });
  if (!student) return NextResponse.json({ error: t("profileNotFound") }, { status: 404 });
  if (student.feedbackLanguage !== "en" && student.feedbackLanguage !== "ar") {
    throw new Error("Stored feedback language is unsupported.");
  }
  if (!isAIConfigured()) {
    return NextResponse.json(
      {
        error: t("aiNotConfigured"),
      },
      { status: 503 },
    );
  }

  const briefFiles = assignment.files.filter((file) => file.role === "BRIEF");
  const evidenceFiles = assignment.files.filter((file) => file.role !== "BRIEF");
  const unreadableFiles = [...briefFiles, ...evidenceFiles].filter(
    (file) => file.extractionStatus !== "EXTRACTED" || !file.extractedText?.trim(),
  );
  const brief = briefFiles
    .map((file) => file.extractedText || "")
    .join("\n\n");
  const submission = evidenceFiles
    .map((file) => file.extractedText || "")
    .join("\n\n");
  if (!brief.trim() || !submission.trim() || unreadableFiles.length > 0) {
    return NextResponse.json(
      {
        error: unreadableFiles.length > 0
          ? t("analysisUnreadable", { files: unreadableFiles.map((file) => file.originalName).join(", ") })
          : t("needBriefSubmission"),
      },
      { status: 422 },
    );
  }
  if (brief.length > AI_BRIEF_CHAR_LIMIT || submission.length > AI_EVIDENCE_CHAR_LIMIT) {
    return NextResponse.json(
      {
        error: t("analysisTooLarge"),
      },
      { status: 413 },
    );
  }

  await prisma.assignment.update({
    where: { id: assignmentId },
    data: { status: "ANALYZING" },
  });

  try {
    const analysis = await analyzeEvidence(brief, submission, {
      ...student,
      feedbackLanguage: student.feedbackLanguage,
      learningGoals: parseLearningGoals(student.learningGoals),
      criteria: [],
    });
    const report = await prisma.$transaction(async (transaction) => {
      const criteria = await Promise.all(
        analysis.criteria.map((criterion, index) =>
          transaction.assessmentCriterion.upsert({
            where: {
              assignmentId_identifier: {
                assignmentId,
                identifier: criterion.identifier,
              },
            },
            create: {
              assignmentId,
              identifier: criterion.identifier,
              description: criterion.description,
              level: criterion.level,
              sortOrder: index,
            },
            update: {
              description: criterion.description,
              level: criterion.level,
              sortOrder: index,
            },
          }),
        ),
      );
      const criteriaByIdentifier = new Map(
        criteria.map((criterion) => [criterion.identifier.toLowerCase(), criterion]),
      );
      const readiness = Math.round(
        (analysis.criteria.filter((criterion) => criterion.status === "MET").length /
          analysis.criteria.length) *
          100,
      );
      const created = await transaction.analysisReport.create({
        data: {
          assignmentId,
          readiness,
          summary: analysis.summary,
          providerModel: configuredAIModel(),
          results: {
            create: analysis.criteria.map((criterion) => {
              const record = criteriaByIdentifier.get(criterion.identifier.toLowerCase());
              if (!record) throw new Error(`Missing criterion record for ${criterion.identifier}.`);
              return {
                criterionId: record.id,
                status: criterion.status,
                evidence: criterion.evidenceQuote,
                explanation: criterion.explanation,
                missingRequirements: criterion.missingRequirements,
                suggestions: criterion.suggestions,
                reference: criterion.reference,
              };
            }),
          },
        },
        select: { id: true },
      });
      await transaction.assignment.update({
        where: { id: assignmentId },
        data: { status: "READY" },
      });
      return created;
    });
    return NextResponse.json({ reportId: report.id });
  } catch (error) {
    await prisma.assignment.update({
      where: { id: assignmentId },
      data: { status: "FAILED" },
    });
    console.error("Assignment analysis failed:", error);
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json(
      {
        error: message.startsWith("AI provider request failed")
          ? t("analysisProviderFailed")
          : t("analysisFailed"),
      },
      { status: 502 },
    );
  }
}

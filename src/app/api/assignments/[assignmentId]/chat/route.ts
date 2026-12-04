import { NextResponse } from "next/server";
import { getTranslations } from "next-intl/server";
import { getAuthenticatedUserId } from "@/lib/api-auth";
import { parseMessageRole } from "@/lib/domain";
import {
  AI_BRIEF_CHAR_LIMIT,
  AI_EVIDENCE_CHAR_LIMIT,
  answerAssignmentQuestion,
  isAIConfigured,
} from "@/lib/ai";
import { prisma } from "@/lib/prisma";
import { parseLearningGoals } from "@/lib/profile";
import { chatInputSchema } from "@/lib/validators";

type RouteContext = { params: Promise<{ assignmentId: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  const t = await getTranslations("api");
  const userId = await getAuthenticatedUserId();
  if (!userId) return NextResponse.json({ error: t("authRequired") }, { status: 401 });
  const { assignmentId } = await params;
  const input = chatInputSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: t("invalidQuestion") }, { status: 400 });
  if (!isAIConfigured()) {
    return NextResponse.json(
      { error: t("assistantNotConfigured") },
      { status: 503 },
    );
  }

  const assignment = await prisma.assignment.findFirst({
    where: { id: assignmentId, userId },
    include: {
      files: true,
      criteria: {
        orderBy: { sortOrder: "asc" },
        select: { identifier: true, level: true, description: true },
      },
    },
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
  if (!brief || !submission || unreadableFiles.length > 0) {
    return NextResponse.json(
      {
        error: unreadableFiles.length > 0
          ? t("assistantUnreadable", { files: unreadableFiles.map((file) => file.originalName).join(", ") })
          : t("assistantNeedsText"),
      },
      { status: 422 },
    );
  }
  if (brief.length > AI_BRIEF_CHAR_LIMIT || submission.length > AI_EVIDENCE_CHAR_LIMIT) {
    return NextResponse.json(
      { error: t("assistantTooLarge") },
      { status: 413 },
    );
  }

  try {
    const history = await prisma.chatMessage.findMany({
      where: { assignmentId },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { role: true, content: true },
    });
    const answer = await answerAssignmentQuestion(
      brief,
      submission,
      {
        ...student,
        feedbackLanguage: student.feedbackLanguage,
        learningGoals: parseLearningGoals(student.learningGoals),
        criteria: assignment.criteria,
      },
      history.reverse().map((message) => ({
        role: parseMessageRole(message.role) === "USER" ? "user" : "assistant",
        content: message.content,
      })),
      input.data.message,
    );
    const messages = await prisma.$transaction([
      prisma.chatMessage.create({
        data: { assignmentId, role: "USER", content: input.data.message },
      }),
      prisma.chatMessage.create({
        data: { assignmentId, role: "ASSISTANT", content: answer },
      }),
    ]);
    return NextResponse.json({
      messages: messages.map(({ id, role, content, createdAt }) => ({
        id,
        role,
        content,
        createdAt,
      })),
    });
  } catch (error) {
    console.error("Assignment assistant failed:", error);
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json(
      {
        error: message.startsWith("AI provider request failed")
          ? t("assistantProviderFailed")
          : t("assistantFailed"),
      },
      { status: 502 },
    );
  }
}

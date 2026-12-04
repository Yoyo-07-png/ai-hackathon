import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import {
  learningGoalsSchema,
  profileResponseSelect,
  qualificationValues,
  serializeStudentProfile,
  specializationValues,
} from "@/lib/profile";

const profileUpdateSchema = z
  .object({
    preferredLanguage: z.enum(["en", "ar"]).optional(),
    feedbackLanguage: z.enum(["en", "ar"]).optional(),
    qualification: z.enum(qualificationValues).nullable().optional(),
    specialization: z.enum(specializationValues).nullable().optional(),
    customSpecialization: z.string().trim().max(120).nullable().optional(),
    institution: z.string().trim().max(160).nullable().optional(),
    studyYear: z.string().trim().max(80).nullable().optional(),
    learningGoals: learningGoalsSchema.optional(),
    onboardingStep: z.number().int().min(1).max(6).optional(),
    onboardingCompleted: z.boolean().optional(),
  })
  .strict();

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ errorCode: "AUTH_REQUIRED" }, { status: 401 });

  const profile = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: profileResponseSelect,
  });
  if (!profile) return NextResponse.json({ errorCode: "PROFILE_NOT_FOUND" }, { status: 404 });

  return NextResponse.json(serializeStudentProfile(profile));
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ errorCode: "AUTH_REQUIRED" }, { status: 401 });

  const input = profileUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ errorCode: "INVALID_PROFILE" }, { status: 400 });

  const current = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: profileResponseSelect,
  });
  if (!current) return NextResponse.json({ errorCode: "PROFILE_NOT_FOUND" }, { status: 404 });

  const data = input.data;
  const qualification =
    data.qualification === undefined ? current.qualification : data.qualification;
  const specialization =
    data.specialization === undefined ? current.specialization : data.specialization;
  const customSpecialization =
    data.customSpecialization === undefined
      ? current.customSpecialization
      : data.customSpecialization || null;

  if (
    data.onboardingCompleted === true &&
    (!qualification ||
      !specialization ||
      (specialization === "OTHER" && !customSpecialization?.trim()))
  ) {
    return NextResponse.json({ errorCode: "ONBOARDING_INCOMPLETE" }, { status: 400 });
  }

  const profile = await prisma.user.update({
    where: { id: session.user.id },
    data: {
      ...(data.preferredLanguage !== undefined && { preferredLanguage: data.preferredLanguage }),
      ...(data.feedbackLanguage !== undefined && { feedbackLanguage: data.feedbackLanguage }),
      ...(data.qualification !== undefined && { qualification: data.qualification }),
      ...(data.specialization !== undefined && { specialization: data.specialization }),
      ...(data.customSpecialization !== undefined && { customSpecialization }),
      ...(data.institution !== undefined && { institution: data.institution || null }),
      ...(data.studyYear !== undefined && { studyYear: data.studyYear || null }),
      ...(data.learningGoals !== undefined && {
        learningGoals: JSON.stringify(data.learningGoals),
      }),
      ...(data.onboardingStep !== undefined && { onboardingStep: data.onboardingStep }),
      ...(data.onboardingCompleted !== undefined && {
        onboardingCompleted: data.onboardingCompleted,
      }),
    },
    select: profileResponseSelect,
  });

  const response = NextResponse.json(serializeStudentProfile(profile));
  if (data.preferredLanguage) {
    response.cookies.set("NEXT_LOCALE", data.preferredLanguage, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
    });
  }
  return response;
}

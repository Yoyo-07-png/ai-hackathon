import { z } from "zod";

export const qualificationValues = [
  "BTEC_LEVEL_2",
  "BTEC_INTERNATIONAL_LEVEL_3",
  "HNC",
  "HND",
  "OTHER",
] as const;

export const specializationValues = [
  "INFORMATION_TECHNOLOGY",
  "BUSINESS",
  "ENGINEERING",
  "ART_AND_DESIGN",
  "APPLIED_SCIENCE",
  "HEALTH_AND_SOCIAL_CARE",
  "COMPUTING",
  "OTHER",
] as const;

export const learningGoalValues = [
  "UNDERSTAND_CRITERIA",
  "PASS_REQUIREMENTS",
  "MERIT_IMPROVEMENT",
  "DISTINCTION_IMPROVEMENT",
  "GRAMMAR_SPELLING",
  "TECHNICAL_ACCURACY",
  "MISSING_EVIDENCE",
  "COMMAND_VERBS",
  "REFERENCES",
] as const;

export type Qualification = (typeof qualificationValues)[number];
export type Specialization = (typeof specializationValues)[number];
export type LearningGoal = (typeof learningGoalValues)[number];

export const learningGoalsSchema = z.array(z.enum(learningGoalValues)).max(learningGoalValues.length);

export function parseLearningGoals(value: string): LearningGoal[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new Error("Stored learning goals are not valid JSON.");
  }
  const result = learningGoalsSchema.safeParse(parsed);
  if (!result.success) throw new Error("Stored learning goals do not match the supported profile format.");
  return result.data;
}

export const profileResponseSelect = {
  preferredLanguage: true,
  feedbackLanguage: true,
  qualification: true,
  specialization: true,
  customSpecialization: true,
  institution: true,
  studyYear: true,
  onboardingCompleted: true,
  onboardingStep: true,
  learningGoals: true,
} as const;

export type StudentProfile = {
  preferredLanguage: string;
  feedbackLanguage: string;
  qualification: string | null;
  specialization: string | null;
  customSpecialization: string | null;
  institution: string | null;
  studyYear: string | null;
  onboardingCompleted: boolean;
  onboardingStep: number;
  learningGoals: LearningGoal[];
};

export function serializeStudentProfile(
  profile: Omit<StudentProfile, "learningGoals"> & { learningGoals: string },
): StudentProfile {
  const { learningGoals, ...rest } = profile;
  return { ...rest, learningGoals: parseLearningGoals(learningGoals) };
}

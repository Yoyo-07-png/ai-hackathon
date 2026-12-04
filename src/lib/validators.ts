import { z } from "zod";

export const assignmentInputSchema = z.object({
  title: z.string().trim().min(2).max(120),
  unitName: z.string().trim().max(120).optional(),
  revisionOf: z.string().regex(/^asg_[a-f0-9]{32}$/).optional(),
});

export const chatInputSchema = z.object({
  message: z.string().trim().min(2).max(2000),
});

export const criterionLevelSchema = z.enum(["PASS", "MERIT", "DISTINCTION"]);
export const achievementStatusSchema = z.enum([
  "MET",
  "PARTIALLY_MET",
  "NOT_MET",
  "UNABLE_TO_VERIFY",
]);

export const aiAnalysisSchema = z.object({
  summary: z.string().min(1).max(4000),
  criteria: z
    .array(
      z.object({
        identifier: z.string().min(1).max(20),
        level: criterionLevelSchema,
        description: z.string().min(1).max(1500),
        briefQuote: z.string().min(1).max(2500),
        prerequisites: z.array(z.string().max(20)).max(15).default([]),
        status: achievementStatusSchema,
        evidenceQuote: z.string().max(1200).default(""),
        explanation: z.string().min(1).max(2500),
        missingRequirements: z.string().max(2000).default(""),
        suggestions: z.string().max(2000).default(""),
        reference: z.string().max(250).nullable().default(null),
      }),
    )
    .min(1)
    .max(100),
});

export const aiChatSchema = z.object({
  answer: z.string().min(1).max(5000),
});

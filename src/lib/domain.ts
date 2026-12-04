const assignmentStatuses = ["UPLOADED", "ANALYZING", "READY", "FAILED"] as const;
const fileRoles = ["BRIEF", "SUBMISSION", "SUPPORTING"] as const;
const extractionStatuses = ["PENDING", "EXTRACTED", "UNSUPPORTED", "FAILED"] as const;
const criterionLevels = ["PASS", "MERIT", "DISTINCTION"] as const;
const achievementStatuses = [
  "MET",
  "PARTIALLY_MET",
  "NOT_MET",
  "UNABLE_TO_VERIFY",
] as const;
const messageRoles = ["USER", "ASSISTANT"] as const;

export type AssignmentStatus = (typeof assignmentStatuses)[number];
export type FileRole = (typeof fileRoles)[number];
export type ExtractionStatus = (typeof extractionStatuses)[number];
export type CriterionLevel = (typeof criterionLevels)[number];
export type AchievementStatus = (typeof achievementStatuses)[number];
export type MessageRole = (typeof messageRoles)[number];

function parseValue<const T extends readonly string[]>(
  values: T,
  value: string,
  label: string,
): T[number] {
  if (!values.some((candidate) => candidate === value)) {
    throw new Error(`Unknown ${label} value in the database: ${value}`);
  }
  return value as T[number];
}

export const parseAssignmentStatus = (value: string) =>
  parseValue(assignmentStatuses, value, "assignment status");
export const parseFileRole = (value: string) => parseValue(fileRoles, value, "file role");
export const parseExtractionStatus = (value: string) =>
  parseValue(extractionStatuses, value, "file extraction status");
export const parseCriterionLevel = (value: string) =>
  parseValue(criterionLevels, value, "criterion level");
export const parseAchievementStatus = (value: string) =>
  parseValue(achievementStatuses, value, "achievement status");
export const parseMessageRole = (value: string) => parseValue(messageRoles, value, "message role");

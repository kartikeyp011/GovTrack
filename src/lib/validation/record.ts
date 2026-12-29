import { z } from "zod";
import { RecordCategory } from "@/generated/prisma/enums";

export const RECORD_CATEGORIES = [
  RecordCategory.NOTIFICATION_TO_COME,
  RecordCategory.REJECTED_POSTS,
  RecordCategory.TO_APPLY,
  RecordCategory.UPCOMING_EXAM,
  RecordCategory.WAITING_FOR_RESULTS,
  RecordCategory.DECLARED_RESULTS,
] as const;

export const CATEGORY_LABELS: Record<RecordCategory, string> = {
  NOTIFICATION_TO_COME: "Notification To Come",
  REJECTED_POSTS: "Rejected Posts",
  TO_APPLY: "To Apply",
  UPCOMING_EXAM: "Upcoming Exam",
  WAITING_FOR_RESULTS: "Waiting for Results",
  DECLARED_RESULTS: "Declared Results",
};

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Validates that a string is a strict YYYY-MM-DD calendar date
 * (e.g., rejects "2026-02-30" or "12-Jan-26").
 */
export function isValidExactIsoDate(value: string): boolean {
  const match = ISO_DATE_RE.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;

  const probe = new Date(Date.UTC(year, month - 1, day));
  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() === month - 1 &&
    probe.getUTCDate() === day
  );
}

/**
 * Normalizes a flexible date/timeline input into { text, exact }.
 * Exact YYYY-MM-DD dates populate both fields; approximate or non-ISO
 * strings (e.g. "Q2 2026", "12-Jan-26") are preserved verbatim in `text`
 * with `exact: null` so approximate timelines are never fabricated into dates.
 */
export function parseFlexibleDateInput(raw: string | null | undefined): {
  text: string | null;
  exact: string | null;
} {
  if (raw == null) return { text: null, exact: null };
  const trimmed = raw.trim();
  if (!trimmed) return { text: null, exact: null };

  if (isValidExactIsoDate(trimmed)) {
    return { text: trimmed, exact: trimmed };
  }

  return { text: trimmed, exact: null };
}

function normalizeOptionalText(val: string | null | undefined): string | null {
  if (val == null) return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

const optionalTrimmedString = (maxLength = 500) =>
  z
    .string()
    .max(maxLength, `Must be at most ${maxLength} characters`)
    .nullish()
    .transform((v) => normalizeOptionalText(v));

const optionalMultilineString = (maxLength = 10000) =>
  z
    .string()
    .max(maxLength, `Must be at most ${maxLength} characters`)
    .nullish()
    .transform((v) => {
      if (v == null) return null;
      const trimmed = v.trim();
      return trimmed.length > 0 ? trimmed : null;
    });

const optionalUrlString = z
  .string()
  .max(2000, "URL must be at most 2000 characters")
  .nullish()
  .transform((v) => normalizeOptionalText(v))
  .refine(
    (v) => {
      if (!v) return true;
      try {
        const parsed = new URL(v);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Must be a valid http:// or https:// URL" }
  );

export const recordCategorySchema = z.nativeEnum(RecordCategory);

export const createRecordInputSchema = z.object({
  category: recordCategorySchema,
  institute: z
    .string()
    .trim()
    .min(1, "Institute is required")
    .max(250, "Institute must be at most 250 characters"),
  post: z
    .string()
    .trim()
    .min(1, "Post / Exam is required")
    .max(250, "Post / Exam must be at most 250 characters"),
  notificationNumber: optionalTrimmedString(250),
  payLevel: optionalTrimmedString(150),
  vacancies: optionalTrimmedString(150),
  fees: optionalTrimmedString(300),
  expectedDate: optionalTrimmedString(150),
  startDate: optionalTrimmedString(150),
  closingDate: optionalTrimmedString(150),
  examDate: optionalTrimmedString(150),
  resultDate: optionalTrimmedString(150),
  duration: optionalTrimmedString(150),
  syllabus: optionalMultilineString(15000),
  rejectionReason: optionalMultilineString(2000),
  nextStage: optionalTrimmedString(300),
  result: optionalMultilineString(2000),
  notificationUrl: optionalUrlString,
  applicationUrl: optionalUrlString,
  userId: optionalTrimmedString(250),
  password: optionalTrimmedString(250),
  idUsed: z
    .union([
      z.enum(["Aadhar", "Driving License", "PAN Card", "Passport"]),
      z.literal(""),
    ])
    .nullish()
    .transform((v) => (v && v.length > 0 ? v : null)),
  notes: optionalMultilineString(10000),
  isDirectApply: z.boolean().optional(),
});

export const updateRecordInputSchema = createRecordInputSchema.partial();

export type CreateRecordInput = z.infer<typeof createRecordInputSchema>;
export type UpdateRecordInput = z.infer<typeof updateRecordInputSchema>;

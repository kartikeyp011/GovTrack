export type RecordCategory =
  | "NOTIFICATION_TO_COME"
  | "REJECTED_POSTS"
  | "TO_APPLY"
  | "UPCOMING_EXAM"
  | "WAITING_FOR_RESULTS"
  | "DECLARED_RESULTS";

export type ChangeOperation =
  | "CREATE"
  | "UPDATE"
  | "CATEGORY_CHANGE"
  | "ARCHIVE"
  | "RESTORE"
  | "DELETE";

export interface RecordDTO {
  id: string;
  category: RecordCategory;
  institute: string;
  post: string;
  notificationNumber: string | null;
  payLevel: string | null;
  vacancies: string | null;
  fees: string | null;
  expectedDateText: string | null;
  expectedDateExact: string | null;
  startDateText: string | null;
  startDateExact: string | null;
  closingDateText: string | null;
  closingDateExact: string | null;
  examDateText: string | null;
  examDateExact: string | null;
  resultDateText: string | null;
  resultDateExact: string | null;
  duration: string | null;
  syllabus: string | null;
  rejectionReason: string | null;
  nextStage: string | null;
  result: string | null;
  notificationUrl: string | null;
  applicationUrl: string | null;
  notes: string | null;
  isArchived: boolean;
  archivedAt: string | null;
  originalCategory: RecordCategory | null;
  isSeedData: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ChangeHistoryDTO {
  id: string;
  recordId: string;
  recordLabel: string;
  operation: ChangeOperation;
  summary: string;
  changesJson: string | null;
  createdAt: string;
}

export interface DuplicateMatch {
  id: string;
  category: RecordCategory;
  institute: string;
  post: string;
  notificationNumber: string | null;
}

export const CATEGORY_ORDER: RecordCategory[] = [
  "TO_APPLY",
  "UPCOMING_EXAM",
  "WAITING_FOR_RESULTS",
  "DECLARED_RESULTS",
  "NOTIFICATION_TO_COME",
  "REJECTED_POSTS",
];

export const CATEGORY_LABELS: Record<RecordCategory, string> = {
  NOTIFICATION_TO_COME: "Notification To Come",
  REJECTED_POSTS: "Rejected Posts",
  TO_APPLY: "To Apply",
  UPCOMING_EXAM: "Upcoming Exam",
  WAITING_FOR_RESULTS: "Waiting for Results",
  DECLARED_RESULTS: "Declared Results",
};

export type DeadlineUrgency = "red" | "amber" | "neutral";

/**
 * Computes deadline urgency using exact YYYY-MM-DD dates only.
 * Approximate or unknown dates always return "neutral".
 */
export function getDeadlineUrgency(exactIsoDate: string | null): {
  urgency: DeadlineUrgency;
  label: string;
} {
  if (!exactIsoDate) {
    return { urgency: "neutral", label: "No exact date" };
  }

  const now = new Date();
  const todayLocal = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );
  const [y, m, d] = exactIsoDate.split("-").map(Number);
  if (!y || !m || !d) {
    return { urgency: "neutral", label: "Approximate" };
  }
  const target = new Date(y, m - 1, d);
  const diffDays = Math.round(
    (target.getTime() - todayLocal.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays < 0) {
    return { urgency: "red", label: `Overdue by ${Math.abs(diffDays)}d` };
  }
  if (diffDays === 0) {
    return { urgency: "red", label: "Closes today" };
  }
  if (diffDays <= 7) {
    return { urgency: "amber", label: `Due in ${diffDays}d` };
  }
  return { urgency: "neutral", label: `In ${diffDays}d` };
}

const MONTHS_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/**
 * Formats an exact YYYY-MM-DD date as "24 Dec 2026" without timezone shifts.
 * Approximate or non-ISO strings are returned verbatim.
 */
export function formatDisplayDate(
  exactIso: string | null,
  rawText: string | null
): string {
  if (exactIso) {
    const parts = exactIso.split("-").map(Number);
    const y = parts[0];
    const m = parts[1];
    const d = parts[2];
    if (y && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${d} ${MONTHS_SHORT[m - 1]} ${y}`;
    }
  }
  return rawText ?? "";
}

/**
 * Returns true when an exact YYYY-MM-DD date is strictly before today (local).
 */
export function isPastExactDate(exactIso: string | null): boolean {
  if (!exactIso) return false;
  const [y, m, d] = exactIso.split("-").map(Number);
  if (!y || !m || !d) return false;
  const now = new Date();
  const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(y, m - 1, d);
  return target.getTime() < todayLocal.getTime();
}

/**
 * Returns true when an exact YYYY-MM-DD date is within [minDays, maxDays]
 * relative to today (local). E.g. (-7, 7) matches 7 days ago through 7 days ahead.
 */
export function isWithinDayWindow(
  exactIso: string | null,
  minDays: number,
  maxDays: number
): boolean {
  if (!exactIso) return false;
  const [y, m, d] = exactIso.split("-").map(Number);
  if (!y || !m || !d) return false;
  const now = new Date();
  const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(y, m - 1, d);
  const diffDays = Math.round(
    (target.getTime() - todayLocal.getTime()) / (1000 * 60 * 60 * 24)
  );
  return diffDays >= minDays && diffDays <= maxDays;
}

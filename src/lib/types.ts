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
  userId: string | null;
  password: string | null;
  idUsed: string | null;
  notes: string | null;
  folderPath: string | null;
  isDirectApply: boolean;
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

export const ID_USED_OPTIONS = [
  "Aadhar",
  "Driving License",
  "PAN Card",
  "Passport",
] as const;

export const CATEGORY_ORDER: RecordCategory[] = [
  "TO_APPLY",
  "UPCOMING_EXAM",
  "WAITING_FOR_RESULTS",
  "DECLARED_RESULTS",
  "NOTIFICATION_TO_COME",
  "REJECTED_POSTS",
];

export const CATEGORY_LABELS: Record<RecordCategory, string> = {
  NOTIFICATION_TO_COME: "Expected Notifications",
  REJECTED_POSTS: "Rejected / Ineligible",
  TO_APPLY: "Applications to Apply",
  UPCOMING_EXAM: "Upcoming Exams",
  WAITING_FOR_RESULTS: "Results Awaited",
  DECLARED_RESULTS: "Declared Results",
};

export type DeadlineUrgency = "urgent" | "warning" | "normal";

/**
 * Computes deadline urgency using exact YYYY-MM-DD dates only.
 * - Overdue or <= 3 days: "urgent"
 * - 4 to 5 days: "warning"
 * - 6+ days or approximate/unknown: "normal"
 */
export function getDeadlineUrgency(exactIsoDate: string | null): {
  urgency: DeadlineUrgency;
  label: string;
  diffDays: number | null;
} {
  if (!exactIsoDate) {
    return { urgency: "normal", label: "No exact date", diffDays: null };
  }

  const now = new Date();
  const todayLocal = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );
  const [y, m, d] = exactIsoDate.split("-").map(Number);
  if (!y || !m || !d) {
    return { urgency: "normal", label: "Approximate", diffDays: null };
  }
  const target = new Date(y, m - 1, d);
  const diffDays = Math.round(
    (target.getTime() - todayLocal.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays < 0) {
    return {
      urgency: "urgent",
      label: `Overdue by ${Math.abs(diffDays)}d`,
      diffDays,
    };
  }
  if (diffDays === 0) {
    return { urgency: "urgent", label: "Closes today", diffDays };
  }
  if (diffDays <= 3) {
    return { urgency: "urgent", label: `Due in ${diffDays}d`, diffDays };
  }
  if (diffDays <= 5) {
    return { urgency: "warning", label: `Due in ${diffDays}d`, diffDays };
  }
  return { urgency: "normal", label: `In ${diffDays}d`, diffDays };
}

/**
 * Formats abbreviated exam duration strings like "90 min 100qs" or "2.5hrs"
 * into readable metadata (e.g. "90 mins · 100 Qs", "2.5 hrs").
 */
export function formatExamDuration(raw: string | null): string {
  if (!raw) return "";
  let text = raw.trim();
  text = text.replace(/(\d+(?:\.\d+)?)\s*min\b/gi, "$1 mins");
  text = text.replace(/(\d+(?:\.\d+)?)\s*hrs?\b/gi, "$1 hrs");
  text = text.replace(/(\d+)\s*qs?\b/gi, "$1 Qs");
  text = text.replace(/\s+(?=\d+\s*Qs\b)/g, " · ");
  return text;
}

/**
 * Formats an ISO timestamp into a relative label like "2 mins ago".
 */
export function formatRelativeSyncTime(isoTimestamp: string | null): string {
  if (!isoTimestamp) return "Not synced yet";
  const diffMs = Date.now() - new Date(isoTimestamp).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 0) return "Last synced just now";
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Last synced just now";
  if (mins === 1) return "Last synced 1 min ago";
  if (mins < 60) return `Last synced ${mins} mins ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs === 1) return "Last synced 1 hr ago";
  if (hrs < 24) return `Last synced ${hrs} hrs ago`;
  return `Last synced ${new Date(isoTimestamp).toLocaleDateString()}`;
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

import type { RecordCategory } from "@/lib/types";

export type NavKey =
  | "DASHBOARD"
  | RecordCategory
  | "DOCUMENTS"
  | "ARCHIVE"
  | "HISTORY"
  | "PROFILE"
  | "SETTINGS";

export const NAV_PATHS: Record<NavKey, string> = {
  DASHBOARD: "/",
  TO_APPLY: "/to-apply",
  UPCOMING_EXAM: "/upcoming-exams",
  WAITING_FOR_RESULTS: "/results-awaited",
  DECLARED_RESULTS: "/declared-results",
  NOTIFICATION_TO_COME: "/notifications",
  REJECTED_POSTS: "/rejected",
  DOCUMENTS: "/documents",
  ARCHIVE: "/archive",
  HISTORY: "/history",
  PROFILE: "/profile",
  SETTINGS: "/settings",
};

export const SLUG_TO_NAV: Record<string, NavKey> = {
  "to-apply": "TO_APPLY",
  "upcoming-exams": "UPCOMING_EXAM",
  "results-awaited": "WAITING_FOR_RESULTS",
  "declared-results": "DECLARED_RESULTS",
  notifications: "NOTIFICATION_TO_COME",
  rejected: "REJECTED_POSTS",
  documents: "DOCUMENTS",
  archive: "ARCHIVE",
  history: "HISTORY",
  profile: "PROFILE",
  settings: "SETTINGS",
};

export function navKeyFromPathname(pathname: string): NavKey {
  const slug = pathname.replace(/^\/+|\/+$/g, "");
  if (!slug) return "DASHBOARD";
  return SLUG_TO_NAV[slug] ?? "DASHBOARD";
}

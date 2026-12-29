import { formatDisplayDate, type RecordCategory, type RecordDTO } from "@/lib/types";

export type GptCheckCategory = "UPCOMING_EXAM" | "WAITING_FOR_RESULTS";

export interface GptDiffItem {
  field:
    | "examDate"
    | "duration"
    | "payLevel"
    | "vacancies"
    | "fees"
    | "syllabus"
    | "notificationNumber"
    | "expectedDate"
    | "resultDate"
    | "result"
    | "nextStage"
    | "notificationUrl"
    | "notes";
  label: string;
  from: string;
  to: string;
}

export interface ProposedGptUpdate {
  record: RecordDTO;
  status: string;
  sourceUrl: string | null;
  suggestedTargetCategory?: RecordCategory;
  diffs: GptDiffItem[];
}

function hasExistingExpectedTimeline(rec: RecordDTO): boolean {
  if (rec.expectedDateExact) return true;
  const text = (rec.expectedDateText ?? "").trim();
  if (!text) return false;
  if (/^(unknown|tba|n\/a|na|-+|none)$/i.test(text)) return false;
  if (/\b(awaited|cbt completed)\b/i.test(text)) return false;
  return /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec|january|february|march|april|june|july|august|september|october|november|december|q[1-4]|20\d{2})\b/i.test(
    text
  );
}

export function buildGptPrompt(
  category: GptCheckCategory,
  records: RecordDTO[]
): string {
  const today = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const activeList = records.filter(
    (r) => !r.isArchived && r.category === category
  );

  const lines = activeList.map((r) => {
    const parts = [
      r.id,
      r.institute,
      r.post,
      r.payLevel || undefined,
      r.notificationNumber || undefined,
    ].filter(Boolean);

    if (category === "UPCOMING_EXAM") {
      parts.push(
        `Exam:${formatDisplayDate(r.examDateExact, r.examDateText) || "TBA"}`
      );
      if (r.duration) parts.push(r.duration);
      const missing: string[] = [];
      if (!r.payLevel) missing.push("payLevel");
      if (!r.vacancies) missing.push("vacancies");
      if (!r.fees) missing.push("fees");
      if (!r.duration) missing.push("duration");
      if (!r.syllabus) missing.push("syllabus");
      if (!r.notificationNumber) missing.push("notificationNumber");
      if (missing.length > 0) {
        parts.push(`[missing:${missing.join(",")}]`);
      }
    } else {
      const exp =
        formatDisplayDate(r.expectedDateExact, r.expectedDateText) || "Unknown";
      parts.push(
        `Expected:${exp}${
          !hasExistingExpectedTimeline(r) ? " [needsExpectedTimeline]" : ""
        }`
      );
      if (r.nextStage) parts.push(`Next:${r.nextStage}`);
    }
    return parts.join(" | ");
  });

  if (category === "UPCOMING_EXAM") {
    return [
      `Today: ${today}. Web-search each Indian govt/PSU exam (exact cycle, ignore 2024/2025) to: (1) verify/confirm if the current Exam date is right or updated/postponed, and (2) fill any [missing:...] fields (payLevel, vacancies, fees, duration, concise syllabus, notificationNumber).`,
      `Return ONLY a \`\`\`json array (skip or mark "no_change" if date is confirmed & nothing new): [{"id":"...","status":"exam_date_confirmed|exam_date_announced|admit_card_out|details_found|exam_completed|no_change","examDate":"YYYY-MM-DD or short text","duration":"...","payLevel":"...","vacancies":"...","fees":"...","syllabus":"short topic summary","notificationNumber":"...","sourceUrl":"https://...","notes":"..."}]`,
      `Records (id | institute | post | pay | notif | current):`,
      ...lines,
    ].join("\n");
  }

  return [
    `Today: ${today}. Web-search for NEW results, cutoffs, merit lists, or next-stage schedules for these Indian govt/PSU exams (match exact cycle, ignore 2024/2025). For [needsExpectedTimeline] items with no result yet, check prev year's exam-to-result gap & estimate "expectedDate" (e.g. "Feb 2027").`,
    `Return ONLY a \`\`\`json array: [{"id":"...","status":"result_declared|next_stage_announced|no_change","expectedDate":"Feb 2027 (only if [needsExpectedTimeline])","resultDate":"YYYY-MM-DD","result":"...","nextStage":"...","sourceUrl":"https://...","notes":"..."}]`,
    `Records (id | institute | post | pay | notif | current):`,
    ...lines,
  ].join("\n");
}

export function buildExamApplyGuidePrompt(record: RecordDTO): string {
  const details = [
    `Exam/Recruitment: ${record.institute} — ${record.post}`,
    record.notificationNumber
      ? `Notification No.: ${record.notificationNumber}`
      : null,
    record.payLevel ? `Pay Level: ${record.payLevel}` : null,
    record.notificationUrl
      ? `Notification URL: ${record.notificationUrl}`
      : null,
    record.applicationUrl
      ? `Application URL: ${record.applicationUrl}`
      : null,
  ]
    .filter(Boolean)
    .join("\n");

  return [
    `Guide me step by step on how to apply for this Indian government/PSU exam, including:`,
    `1. Official application portal & registration steps`,
    `2. Eligibility, age limit & qualification check`,
    `3. Documents, photo/signature size & format requirements`,
    `4. Fee payment & final submission checklist`,
    ``,
    details,
  ].join("\n");
}

export function openChatGptWithPrompt(prompt: string): void {
  try {
    void navigator.clipboard?.writeText(prompt);
  } catch {
    // Clipboard API unavailable
  }
  const encoded = encodeURIComponent(prompt);
  const chatUrl =
    encoded.length <= 6000
      ? `https://chatgpt.com/?q=${encoded}`
      : "https://chatgpt.com/";
  window.open(chatUrl, "_blank", "noopener,noreferrer");
}

function isValidHttpUrl(val: unknown): val is string {
  if (typeof val !== "string" || !val.trim()) return false;
  try {
    const parsed = new URL(val.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function cleanStr(val: unknown): string {
  return typeof val === "string" ? val.trim() : "";
}

function extractJsonArrayText(raw: string): string {
  let text = raw.trim();

  // Strip outer wrapping quotes if pasted as a quoted string
  if (
    (text.startsWith('"') && text.endsWith('"')) ||
    (text.startsWith("'") && text.endsWith("'"))
  ) {
    text = text.slice(1, -1).trim();
  }

  // Decode common HTML entities (e.g. ChatGPT markdown copy emits &#x20;)
  text = text
    .replace(/&#x20;/gi, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">");

  // Unescape markdown line continuations and non-JSON backslash escapes (e.g. \:, \.)
  text = text.replace(/\\\r?\n/g, "\n").replace(/\\([^"\\/bfnrtu])/g, "$1");

  const fenceMatch = /```(?:json)?\s*([\s\S]*?)```/i.exec(text);
  const candidate = fenceMatch ? fenceMatch[1].trim() : text;
  const start = candidate.indexOf("[");
  const end = candidate.lastIndexOf("]");
  if (start !== -1 && end > start) {
    return candidate.slice(start, end + 1);
  }
  return candidate;
}

export function parseGptJsonResponse(
  raw: string,
  recordsById: Map<string, RecordDTO>,
  category: GptCheckCategory
): {
  updates: ProposedGptUpdate[];
  skippedNoChangeCount: number;
  error: string | null;
} {
  if (!raw.trim()) {
    return { updates: [], skippedNoChangeCount: 0, error: null };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(extractJsonArrayText(raw));
  } catch {
    return {
      updates: [],
      skippedNoChangeCount: 0,
      error: "Could not parse JSON array. Make sure you pasted the full JSON array from ChatGPT.",
    };
  }

  if (!Array.isArray(parsed)) {
    return {
      updates: [],
      skippedNoChangeCount: 0,
      error: "Expected a JSON array `[...]` from ChatGPT.",
    };
  }

  const updates: ProposedGptUpdate[] = [];
  let skippedNoChangeCount = 0;

  for (const rawItem of parsed) {
    if (!rawItem || typeof rawItem !== "object") continue;
    const item = rawItem as Record<string, unknown>;
    const id = cleanStr(item.id);
    if (!id) continue;
    const rec = recordsById.get(id);
    if (!rec) continue;

    const status = cleanStr(item.status) || "updated";

    const sourceUrl = isValidHttpUrl(item.sourceUrl)
      ? item.sourceUrl.trim()
      : null;

    const diffs: GptDiffItem[] = [];

    const addDiff = (
      field: GptDiffItem["field"],
      label: string,
      currentVal: string | null | undefined,
      nextVal: string
    ) => {
      const prev = (currentVal ?? "").trim();
      if (!nextVal || nextVal === prev) return;
      diffs.push({
        field,
        label,
        from: prev || "—",
        to: nextVal,
      });
    };

    if (category === "UPCOMING_EXAM") {
      addDiff(
        "examDate",
        "Exam Date",
        formatDisplayDate(rec.examDateExact, rec.examDateText),
        cleanStr(item.examDate)
      );
      addDiff("duration", "Duration", rec.duration, cleanStr(item.duration));
      if (!rec.payLevel) {
        addDiff("payLevel", "Pay Level", rec.payLevel, cleanStr(item.payLevel));
      }
      if (!rec.vacancies) {
        addDiff(
          "vacancies",
          "Vacancies",
          rec.vacancies,
          cleanStr(item.vacancies)
        );
      }
      if (!rec.fees) {
        addDiff("fees", "Fees", rec.fees, cleanStr(item.fees));
      }
      if (!rec.syllabus) {
        addDiff("syllabus", "Syllabus", rec.syllabus, cleanStr(item.syllabus));
      }
      if (!rec.notificationNumber) {
        addDiff(
          "notificationNumber",
          "Notification No.",
          rec.notificationNumber,
          cleanStr(item.notificationNumber)
        );
      }
    } else {
      if (!hasExistingExpectedTimeline(rec)) {
        addDiff(
          "expectedDate",
          "Expected Timeline",
          formatDisplayDate(rec.expectedDateExact, rec.expectedDateText),
          cleanStr(item.expectedDate)
        );
      }
      addDiff(
        "resultDate",
        "Result Date",
        formatDisplayDate(rec.resultDateExact, rec.resultDateText),
        cleanStr(item.resultDate)
      );
      addDiff("result", "Result", rec.result, cleanStr(item.result));
      addDiff(
        "nextStage",
        "Next Stage",
        rec.nextStage,
        cleanStr(item.nextStage)
      );
    }

    if (sourceUrl && !rec.notificationUrl && (status !== "no_change" || diffs.length > 0)) {
      addDiff(
        "notificationUrl",
        "Notification PDF Link",
        rec.notificationUrl,
        sourceUrl
      );
    }

    const incomingNotes = cleanStr(item.notes);
    if (incomingNotes && (status !== "no_change" || diffs.length > 0)) {
      const existingNotes = (rec.notes ?? "").trim();
      if (!existingNotes.includes(incomingNotes)) {
        const merged = existingNotes
          ? `${existingNotes}\n${incomingNotes}`
          : incomingNotes;
        diffs.push({
          field: "notes",
          label: "Notes",
          from: existingNotes || "—",
          to: merged,
        });
      }
    }

    const suggestedTargetCategory: RecordCategory | undefined =
      category === "UPCOMING_EXAM" && status === "exam_completed"
        ? "WAITING_FOR_RESULTS"
        : category === "WAITING_FOR_RESULTS" && status === "result_declared"
        ? "DECLARED_RESULTS"
        : undefined;

    if (status === "no_change" && diffs.length === 0 && !suggestedTargetCategory) {
      skippedNoChangeCount += 1;
      continue;
    }

    if (diffs.length === 0 && !suggestedTargetCategory) continue;

    updates.push({
      record: rec,
      status,
      sourceUrl,
      suggestedTargetCategory,
      diffs,
    });
  }

  return { updates, skippedNoChangeCount, error: null };
}

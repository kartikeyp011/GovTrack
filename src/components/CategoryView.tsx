"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  Clock,
  ExternalLink,
  KeyRound,
  Pencil,
  Plus,
  Search,
  User,
  X,
} from "lucide-react";
import {
  CATEGORY_LABELS,
  formatDisplayDate,
  formatExamDuration,
  getDeadlineUrgency,
  isPastExactDate,
  type RecordCategory,
  type RecordDTO,
} from "@/lib/types";
import type { QuickCredentialField } from "@/components/QuickCredentialsModal";
import type { GptCheckCategory } from "@/lib/gptUpdates";

interface CategoryViewProps {
  mode: "category" | "archive";
  category?: RecordCategory;
  records: RecordDTO[];
  loading: boolean;
  initialSearch?: string;
  onAddNew: (category: RecordCategory) => void;
  onSelectRecord: (record: RecordDTO) => void;
  onEdit: (record: RecordDTO) => void;
  onMove: (record: RecordDTO, targetCategory: RecordCategory) => void;
  onArchive: (record: RecordDTO) => void;
  onRestore: (record: RecordDTO) => void;
  onRequestDelete: (record: RecordDTO) => void;
  onQuickEditCredentials?: (
    record: RecordDTO,
    focusField: QuickCredentialField
  ) => void;
  onOpenGptCheck?: (category: GptCheckCategory) => void;
}

type SortKey =
  | "updatedAt"
  | "institute"
  | "closingDateExact"
  | "examDateExact"
  | "expectedDate";

const MONTH_INDEX: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

function getExpectedTimelineSortKey(rec: RecordDTO): number {
  if (rec.expectedDateExact) {
    const [y, m, d] = rec.expectedDateExact.split("-").map(Number);
    if (y && m && d) return y * 10000 + m * 100 + d;
  }

  const text = (rec.expectedDateText ?? "").trim();
  if (!text) return 0;
  if (
    /^(unknown|tba|n\/a|na|-+|none)$/i.test(text) ||
    /\b(awaited|cbt completed)\b/i.test(text)
  ) {
    return 0;
  }

  const monthMatch =
    /\b(jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|nov|november|dec|december)\b/i.exec(
      text
    );
  const yearMatch = /\b(20\d{2})\b/.exec(text);
  const quarterMatch = /\bq([1-4])\b/i.exec(text);

  if (!monthMatch && !yearMatch && !quarterMatch) {
    return 0;
  }

  const year = yearMatch ? Number(yearMatch[1]) : new Date().getFullYear();
  const month = monthMatch
    ? MONTH_INDEX[monthMatch[1].toLowerCase()]
    : quarterMatch
    ? (Number(quarterMatch[1]) - 1) * 3 + 1
    : 1;

  return year * 10000 + month * 100 + 1;
}

export function CategoryView({
  mode,
  category,
  records,
  loading,
  initialSearch = "",
  onAddNew,
  onSelectRecord,
  onEdit,
  onQuickEditCredentials,
  onOpenGptCheck,
}: CategoryViewProps) {
  const [search, setSearch] = useState(initialSearch);
  const [searchOpen, setSearchOpen] = useState(Boolean(initialSearch));
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  async function handleCopy(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1500);
    } catch {
      // Clipboard API unavailable
    }
  }
  const [sortBy, setSortBy] = useState<SortKey>(() =>
    category === "TO_APPLY"
      ? "closingDateExact"
      : category === "UPCOMING_EXAM"
      ? "examDateExact"
      : category === "WAITING_FOR_RESULTS"
      ? "expectedDate"
      : "updatedAt"
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = records.filter((rec) => {
      if (mode === "archive") {
        if (!rec.isArchived) return false;
      } else {
        if (rec.isArchived || rec.category !== category) return false;
      }

      if (!q) return true;
      const haystack = [
        rec.institute,
        rec.post,
        rec.notificationNumber,
        rec.payLevel,
        rec.notes,
        rec.syllabus,
        rec.result,
        rec.rejectionReason,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });

    return [...list].sort((a, b) => {
      if (sortBy === "institute") {
        return a.institute.localeCompare(b.institute);
      }
      if (sortBy === "closingDateExact") {
        const da = a.closingDateExact ?? "9999-99-99";
        const db = b.closingDateExact ?? "9999-99-99";
        return da.localeCompare(db);
      }
      if (sortBy === "examDateExact") {
        const da = a.examDateExact ?? "9999-99-99";
        const db = b.examDateExact ?? "9999-99-99";
        return da.localeCompare(db);
      }
      if (sortBy === "expectedDate") {
        const ka = getExpectedTimelineSortKey(a);
        const kb = getExpectedTimelineSortKey(b);
        if (ka !== kb) return ka - kb;
        return a.institute.localeCompare(b.institute);
      }
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [records, mode, category, search, sortBy]);

  const title =
    mode === "archive"
      ? "Archive"
      : category
      ? CATEGORY_LABELS[category]
      : "Records";

  const isApplyPage = mode === "category" && category === "TO_APPLY";
  const isExamPage = mode === "category" && category === "UPCOMING_EXAM";

  const pageBgCls =
    mode === "archive"
      ? "bg-[#f5f5f4]"
      : category === "TO_APPLY"
      ? "bg-[#fefce8]"
      : category === "UPCOMING_EXAM"
      ? "bg-[#eff6ff]"
      : category === "WAITING_FOR_RESULTS"
      ? "bg-[#f5f3ff]"
      : category === "DECLARED_RESULTS"
      ? "bg-[#ecfdf5]"
      : category === "NOTIFICATION_TO_COME"
      ? "bg-[#fff7ed]"
      : category === "REJECTED_POSTS"
      ? "bg-[#fff1f2]"
      : "bg-[#faf7f1]";

  const countPillCls = isApplyPage
    ? "bg-[#fef08a] text-[#854d0e]"
    : isExamPage
    ? "bg-[#dbeafe] text-[#1e40af]"
    : "bg-white/80 text-[#374151]";

  const tableHeadCls = isApplyPage
    ? "border-b border-[#fde047] bg-[#fef9c3] text-[#713f12]"
    : isExamPage
    ? "border-b border-[#bfdbfe] bg-[#dbeafe] text-[#1e3a8a]"
    : "border-b border-[#e3dcd2] bg-[#f7f2ea] text-[#665f56]";

  const rowHoverCls = isApplyPage
    ? "hover:bg-[#fefce8] focus:bg-[#fefce8]"
    : isExamPage
    ? "hover:bg-[#eff6ff] focus:bg-[#eff6ff]"
    : "hover:bg-[#faf7f1] focus:bg-[#faf7f1]";

  return (
    <section className={`flex-1 p-5 sm:p-7 lg:p-8 ${pageBgCls}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eee8df] pb-4">
        <div className="flex items-center gap-2.5">
          {(isApplyPage || isExamPage) && (
            <span
              className={`h-5 w-1.5 rounded-full ${
                isApplyPage ? "bg-[#eab308]" : "bg-[#3b82f6]"
              }`}
            />
          )}
          <h2 className="text-xl font-bold tracking-tight text-[#111827]">
            {title}
          </h2>
          <span
            className={`inline-flex h-6 min-w-[26px] items-center justify-center rounded-full px-2.5 text-xs font-bold tabular-nums ${countPillCls}`}
          >
            {filtered.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {searchOpen ? (
            <label className="flex h-10 w-56 items-center gap-2 border border-[#D1D5DB] bg-[#faf7f1] px-3 sm:w-64">
              <Search size={15} className="shrink-0 text-[#4B5563]" />
              <input
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setSearch("");
                    setSearchOpen(false);
                  }
                }}
                placeholder={`Search ${title.toLowerCase()}...`}
                className="min-w-0 flex-1 bg-transparent text-xs text-[#292725] outline-none placeholder:text-[#756c61]"
              />
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setSearchOpen(false);
                }}
                aria-label="Close search"
                className="text-[#4B5563] hover:text-black"
              >
                <X size={14} />
              </button>
            </label>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={`Search ${title.toLowerCase()}`}
              title={`Search ${title.toLowerCase()}`}
              className="flex h-10 w-10 items-center justify-center border border-[#D1D5DB] bg-[#faf7f1] text-[#374151] transition hover:bg-[#f2ece3]"
            >
              <Search size={16} />
            </button>
          )}

          <select
            aria-label="Sort records"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="h-10 border border-[#D1D5DB] bg-[#faf7f1] px-3 text-xs text-[#292725]"
          >
            {category === "TO_APPLY" ? (
              <>
                <option value="closingDateExact">Sort: Closing date</option>
                <option value="institute">Sort: Institute (A–Z)</option>
                <option value="updatedAt">Sort: Recently updated</option>
              </>
            ) : category === "UPCOMING_EXAM" ? (
              <>
                <option value="examDateExact">Sort: Exam date</option>
                <option value="institute">Sort: Institute (A–Z)</option>
                <option value="updatedAt">Sort: Recently updated</option>
              </>
            ) : category === "WAITING_FOR_RESULTS" ? (
              <>
                <option value="expectedDate">Sort: Expected timeline</option>
                <option value="institute">Sort: Institute (A–Z)</option>
                <option value="updatedAt">Sort: Recently updated</option>
              </>
            ) : (
              <>
                <option value="updatedAt">Sort: Recently updated</option>
                <option value="institute">Sort: Institute (A–Z)</option>
                <option value="closingDateExact">Sort: Closing date</option>
                <option value="examDateExact">Sort: Exam date</option>
              </>
            )}
          </select>

          {mode === "category" &&
            (category === "UPCOMING_EXAM" ||
              category === "WAITING_FOR_RESULTS") &&
            onOpenGptCheck && (
              <button
                type="button"
                onClick={() => onOpenGptCheck(category)}
                aria-label="GPT Update Check"
                title="GPT Update Check — Generate prompt & paste results"
                className="flex h-10 w-10 items-center justify-center border border-[#D1D5DB] bg-[#faf7f1] text-[#111827] transition hover:bg-[#f2ece3]"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="h-5 w-5"
                  aria-hidden="true"
                >
                  <path d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z" />
                </svg>
              </button>
            )}

          {mode === "category" && category && (
            <button
              type="button"
              onClick={() => onAddNew(category)}
              className="flex h-10 items-center gap-2 bg-[#111827] px-4 text-xs font-medium text-white hover:bg-black"
            >
              <Plus size={15} /> Add Record
            </button>
          )}
        </div>
      </div>

      {/* Table / Empty / Loading */}
      {loading ? (
        <div className="mt-6 border border-[#eee8df] bg-[#faf7f1] p-8 text-center text-xs text-[#827b73]">
          Loading records...
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-6 border border-dashed border-[#d7cbbd] bg-[#faf7f1] p-8 text-center">
          <p className="text-sm font-medium text-[#39352f]">
            {search
              ? "No matching records found."
              : mode === "archive"
              ? "Your archive is empty."
              : `No records in ${title} yet.`}
          </p>
          <p className="mt-1 text-xs text-[#827b73]">
            {mode === "archive"
              ? "Archived records can be restored to their original category at any time."
              : "Add a recruitment record to start tracking it here."}
          </p>
          {mode === "category" && category && !search && (
            <button
              type="button"
              onClick={() => onAddNew(category)}
              className="mt-4 inline-flex items-center gap-2 bg-[#242321] px-4 py-2 text-xs font-medium text-white hover:bg-black"
            >
              <Plus size={14} /> Add first record
            </button>
          )}
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto border border-[#e5ddd2]/80 bg-white/85">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className={`text-xs font-semibold uppercase tracking-wider ${tableHeadCls}`}>
                <th className="px-3 py-3">Institute &amp; Post</th>
                <th className="px-3 py-3">
                  {category === "TO_APPLY" || category === "UPCOMING_EXAM"
                    ? "Pay Level"
                    : "Notification / Pay"}
                </th>
                <th className="px-3 py-3">
                  {mode === "archive"
                    ? "Original Category"
                    : category === "UPCOMING_EXAM"
                    ? "Exam Date & Duration"
                    : category === "WAITING_FOR_RESULTS"
                    ? "Expected Timeline"
                    : category === "DECLARED_RESULTS"
                    ? "Result Date"
                    : category === "NOTIFICATION_TO_COME"
                    ? "Expected Date"
                    : "Closing Date"}
                </th>
                <th className="px-3 py-3">
                  {mode === "archive"
                    ? "Archived On"
                    : category === "REJECTED_POSTS"
                    ? "Rejection Reason"
                    : category === "DECLARED_RESULTS"
                    ? "Result"
                    : category === "WAITING_FOR_RESULTS"
                    ? "Next Stage"
                    : category === "TO_APPLY" || category === "UPCOMING_EXAM"
                    ? "Vacancies"
                    : "Vacancies / Fees"}
                </th>
                {(category === "TO_APPLY" || category === "UPCOMING_EXAM") && (
                  <th className="px-3 py-3">Fees</th>
                )}
                {category === "UPCOMING_EXAM" && (
                  <th className="px-3 py-3">Syllabus</th>
                )}
                <th className="w-12 px-3 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eee8df]">
              {filtered.map((rec) => {
                const deadline = getDeadlineUrgency(rec.closingDateExact);
                const badgeCls =
                  deadline.urgency === "urgent"
                    ? "bg-[#DC2626] text-white font-semibold"
                    : deadline.urgency === "warning"
                    ? "bg-[#F59E0B] text-[#1F1600] font-semibold"
                    : "bg-[#E5E7EB] text-[#1F2937] font-medium";

                return (
                  <tr
                    key={rec.id}
                    tabIndex={0}
                    onClick={() => onSelectRecord(rec)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelectRecord(rec);
                      }
                    }}
                    className={`cursor-pointer transition focus:outline-none ${rowHoverCls}`}
                  >
                    <td className="px-3 py-3">
                      <p className="font-semibold text-[#292725]">
                        {rec.institute}
                      </p>
                      <p className="mt-0.5 text-xs text-[#51483f]">
                        {rec.post}
                      </p>
                    </td>

                    <td className="px-3 py-3 text-xs text-[#51483f]">
                      {category === "TO_APPLY" || category === "UPCOMING_EXAM" ? (
                        <p>{rec.payLevel || "---"}</p>
                      ) : !rec.notificationNumber && !rec.payLevel ? (
                        <p>---</p>
                      ) : (
                        <>
                          {rec.notificationNumber && (
                            <p>{rec.notificationNumber}</p>
                          )}
                          {rec.payLevel && (
                            <p
                              className={
                                rec.notificationNumber
                                  ? "mt-0.5 text-xs text-[#827b73]"
                                  : ""
                              }
                            >
                              {rec.payLevel}
                            </p>
                          )}
                        </>
                      )}
                    </td>

                    <td className="px-3 py-3 text-xs">
                      {mode === "archive" ? (
                        <span className="bg-[#f2ece3] px-2 py-1 text-xs text-[#51483f]">
                          {rec.originalCategory
                            ? CATEGORY_LABELS[rec.originalCategory]
                            : CATEGORY_LABELS[rec.category]}
                        </span>
                      ) : category === "UPCOMING_EXAM" ? (
                        <div className="flex flex-col items-start gap-1">
                          <p className="font-medium text-[#292725]">
                            {formatDisplayDate(rec.examDateExact, rec.examDateText) || "TBA"}
                          </p>
                          {isPastExactDate(rec.examDateExact) && (
                            <span className="inline-flex items-center gap-1 border border-[#d7cbbd] bg-[#f2ece3] px-2 py-0.5 text-xs font-semibold text-[#51483f]">
                              <Check size={12} /> Exam passed
                            </span>
                          )}
                          {rec.duration && (
                            <p className="text-xs text-[#4B5563]">
                              {formatExamDuration(rec.duration)}
                            </p>
                          )}
                        </div>
                      ) : category === "WAITING_FOR_RESULTS" ||
                        category === "NOTIFICATION_TO_COME" ? (
                        <span className="text-[#292725]">
                          {formatDisplayDate(rec.expectedDateExact, rec.expectedDateText) || "Unknown"}
                        </span>
                      ) : category === "DECLARED_RESULTS" ? (
                        <span className="text-[#292725]">
                          {formatDisplayDate(rec.resultDateExact, rec.resultDateText) || "—"}
                        </span>
                      ) : (
                        <div className="flex flex-col items-start gap-1">
                          <span className="text-[#292725]">
                            {formatDisplayDate(rec.closingDateExact, rec.closingDateText) || "—"}
                          </span>
                          {rec.closingDateExact && (
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs ${badgeCls}`}
                            >
                              {deadline.urgency === "urgent" ? (
                                <AlertCircle size={12} />
                              ) : deadline.urgency === "warning" ? (
                                <Clock size={12} />
                              ) : null}
                              {deadline.label}
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="max-w-[260px] px-3 py-3 text-xs text-[#51483f]">
                      {mode === "archive" ? (
                        rec.archivedAt
                          ? new Date(rec.archivedAt).toLocaleDateString()
                          : "—"
                      ) : category === "REJECTED_POSTS" ? (
                        <p className="line-clamp-2">
                          {rec.rejectionReason || "—"}
                        </p>
                      ) : category === "DECLARED_RESULTS" ? (
                        <p className="line-clamp-2">{rec.result || "—"}</p>
                      ) : category === "WAITING_FOR_RESULTS" ? (
                        <p className="line-clamp-2">{rec.nextStage || "—"}</p>
                      ) : category === "TO_APPLY" || category === "UPCOMING_EXAM" ? (
                        <p>{rec.vacancies || "—"}</p>
                      ) : (
                        <div>
                          <p>{rec.vacancies ? `${rec.vacancies} vac.` : "—"}</p>
                          {rec.fees && (
                            <p className="mt-0.5 truncate text-xs text-[#827b73]">
                              {rec.fees}
                            </p>
                          )}
                        </div>
                      )}
                    </td>

                    {(category === "TO_APPLY" || category === "UPCOMING_EXAM") && (
                      <td className="px-3 py-3 text-xs text-[#51483f]">
                        {rec.fees === "0" ? "Free (₹0)" : rec.fees || "—"}
                      </td>
                    )}

                    {category === "UPCOMING_EXAM" && (
                      <td className="max-w-[260px] px-3 py-3 text-xs text-[#51483f]">
                        <p className="line-clamp-2">{rec.syllabus || "—"}</p>
                      </td>
                    )}

                    <td className="px-3 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {category !== "NOTIFICATION_TO_COME" &&
                          category !== "REJECTED_POSTS" && (
                            <>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (rec.userId) {
                                    void handleCopy(
                                      `${rec.id}:userId`,
                                      rec.userId
                                    );
                                  } else {
                                    onQuickEditCredentials?.(rec, "userId");
                                  }
                                }}
                                aria-label={
                                  rec.userId
                                    ? `Copy User ID: ${rec.userId}`
                                    : "Add User ID"
                                }
                                title={
                                  rec.userId
                                    ? `Copy User ID: ${rec.userId}`
                                    : "Click to add User ID"
                                }
                                className={`flex h-8 w-8 items-center justify-center border transition ${
                                  copiedKey === `${rec.id}:userId`
                                    ? "border-[#16a34a] bg-[#22c55e] text-white"
                                    : rec.userId
                                    ? "border-[#0d9488] bg-[#14b8a6] text-white hover:bg-[#0d9488]"
                                    : "cursor-pointer border-[#e5e7eb] bg-[#f3f4f6] text-[#9ca3af] opacity-55 hover:border-[#d1d5db] hover:opacity-90"
                                }`}
                              >
                                {copiedKey === `${rec.id}:userId` ? (
                                  <Check size={15} />
                                ) : (
                                  <User size={15} />
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (rec.password) {
                                    void handleCopy(
                                      `${rec.id}:password`,
                                      rec.password
                                    );
                                  } else {
                                    onQuickEditCredentials?.(rec, "password");
                                  }
                                }}
                                aria-label={
                                  rec.password ? "Copy Password" : "Add Password"
                                }
                                title={
                                  rec.password
                                    ? "Copy Password"
                                    : "Click to add Password"
                                }
                                className={`flex h-8 w-8 items-center justify-center border transition ${
                                  copiedKey === `${rec.id}:password`
                                    ? "border-[#16a34a] bg-[#22c55e] text-white"
                                    : rec.password
                                    ? "border-[#7c3aed] bg-[#8b5cf6] text-white hover:bg-[#7c3aed]"
                                    : "cursor-pointer border-[#e5e7eb] bg-[#f3f4f6] text-[#9ca3af] opacity-55 hover:border-[#d1d5db] hover:opacity-90"
                                }`}
                              >
                                {copiedKey === `${rec.id}:password` ? (
                                  <Check size={15} />
                                ) : (
                                  <KeyRound size={15} />
                                )}
                              </button>
                            </>
                          )}

                        {rec.applicationUrl ? (
                          <a
                            href={rec.applicationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            aria-label="Open Application Portal"
                            title="Open Application Portal"
                            className="flex h-8 w-8 items-center justify-center border border-[#2563eb] bg-[#3b82f6] text-white transition hover:bg-[#2563eb]"
                          >
                            <ExternalLink size={15} />
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onQuickEditCredentials?.(rec, "applicationUrl");
                            }}
                            aria-label="Add Application link"
                            title="Click to add Application link"
                            className="flex h-8 w-8 cursor-pointer items-center justify-center border border-[#e5e7eb] bg-[#f3f4f6] text-[#9ca3af] opacity-55 transition hover:border-[#d1d5db] hover:opacity-90"
                          >
                            <ExternalLink size={15} />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEdit(rec);
                          }}
                          aria-label="Edit record"
                          title="Edit record"
                          className="flex h-8 w-8 items-center justify-center border border-[#d7cbbd] bg-[#faf7f1] text-[#374151] transition hover:bg-[#f2ece3] hover:text-[#111827]"
                        >
                          <Pencil size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

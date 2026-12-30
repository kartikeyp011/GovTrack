"use client";

import { useMemo, useState } from "react";
import {
  Archive,
  Ban,
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Plus,
  Search,
  X,
} from "lucide-react";
import {
  CATEGORY_LABELS,
  type RecordCategory,
  type RecordDTO,
} from "@/lib/types";
import type { QuickCredentialField } from "@/components/QuickCredentialsModal";
import type { GptCheckCategory } from "@/lib/gptUpdates";
import { OpenAiIcon } from "@/components/OpenAiIcon";
import { CardGridLayout } from "@/components/category-layouts/CardGridLayout";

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

  const sortBy: SortKey =
    category === "TO_APPLY"
      ? "closingDateExact"
      : category === "UPCOMING_EXAM"
      ? "examDateExact"
      : category === "WAITING_FOR_RESULTS"
      ? "expectedDate"
      : "updatedAt";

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

  const headerBadge =
    mode === "archive"
      ? { Icon: Archive, cls: "bg-[#2563eb] text-white" }
      : category === "TO_APPLY"
      ? { Icon: BriefcaseBusiness, cls: "bg-[#2563eb] text-white" }
      : category === "UPCOMING_EXAM"
      ? { Icon: CalendarDays, cls: "bg-[#2563eb] text-white" }
      : category === "WAITING_FOR_RESULTS"
      ? { Icon: Clock3, cls: "bg-[#2563eb] text-white" }
      : category === "DECLARED_RESULTS"
      ? { Icon: CheckCircle2, cls: "bg-[#2563eb] text-white" }
      : category === "NOTIFICATION_TO_COME"
      ? { Icon: Bell, cls: "bg-[#2563eb] text-white" }
      : category === "REJECTED_POSTS"
      ? { Icon: Ban, cls: "bg-[#2563eb] text-white" }
      : { Icon: BriefcaseBusiness, cls: "bg-[#2563eb] text-white" };

  const HeaderIcon = headerBadge.Icon;

  const pageBgCls = "bg-[#dbeafe]";

  return (
    <section
      className={`flex-1 px-5 pb-6 pt-8 sm:px-7 sm:pb-8 sm:pt-10 lg:px-8 lg:pb-8 lg:pt-12 ${pageBgCls}`}
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg shadow-2xs ${headerBadge.cls}`}
          >
            <HeaderIcon size={16} />
          </span>
          <h2 className="text-[26px] font-bold leading-tight tracking-[-0.025em] text-[#0F172A]">
            {title}
          </h2>
          <span className="text-lg font-semibold tabular-nums text-[#64748B]">
            {filtered.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {searchOpen ? (
            <label className="flex h-[38px] w-full items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 shadow-2xs sm:w-64 lg:w-[400px]">
              <Search size={14} className="shrink-0 text-[#4B5563]" />
              <input
                type="search"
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
                className="min-w-0 flex-1 bg-transparent text-xs text-[#0F172A] outline-none placeholder:text-[#64748B]"
              />
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setSearchOpen(false);
                }}
                aria-label="Close search"
                className="text-[#4B5563] hover:text-[#0F172A]"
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
              className="flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#334155] shadow-2xs transition hover:bg-[#F8FAFC]"
            >
              <Search size={16} />
            </button>
          )}

          {mode === "category" &&
            (category === "UPCOMING_EXAM" ||
              category === "WAITING_FOR_RESULTS") &&
            onOpenGptCheck && (
              <button
                type="button"
                onClick={() => onOpenGptCheck(category)}
                aria-label="GPT Update Check"
                title="GPT Update Check — Generate prompt & paste results"
                className="flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#0F172A] shadow-2xs transition hover:bg-[#F8FAFC]"
              >
                <OpenAiIcon className="h-5 w-5" />
              </button>
            )}

          {mode === "category" && category && (
            <button
              type="button"
              onClick={() => onAddNew(category)}
              className="flex h-[38px] items-center gap-2 rounded-lg bg-[#0F172A] px-4 text-xs font-semibold text-white shadow-[0_2px_6px_rgba(15,23,42,0.15)] transition hover:-translate-y-0.5 hover:bg-[#1E293B]"
            >
              <Plus size={15} /> Add Record
            </button>
          )}
        </div>
      </div>

      {/* Floating Card Grid / Empty / Loading */}
      {loading ? (
        <div className="mt-6 rounded-2xl border border-[#e2e8f0] bg-white p-8 text-center text-xs text-[#64748b]">
          Loading records...
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-[#cbd5e1] bg-white p-8 text-center">
          <p className="text-sm font-medium text-[#0F172A]">
            {search
              ? "No matching records found."
              : mode === "archive"
              ? "Your archive is empty."
              : `No records in ${title} yet.`}
          </p>
          <p className="mt-1 text-xs text-[#64748b]">
            {mode === "archive"
              ? "Archived records can be restored to their original category at any time."
              : "Add a recruitment record to start tracking it here."}
          </p>
          {mode === "category" && category && !search && (
            <button
              type="button"
              onClick={() => onAddNew(category)}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E293B]"
            >
              <Plus size={14} /> Add first record
            </button>
          )}
        </div>
      ) : (
        <CardGridLayout
          mode={mode}
          category={category}
          records={filtered}
          copiedKey={copiedKey}
          onCopy={(k, v) => void handleCopy(k, v)}
          onSelectRecord={onSelectRecord}
          onEdit={onEdit}
          onQuickEditCredentials={onQuickEditCredentials}
        />
      )}
    </section>
  );
}

"use client";

import { AlertCircle, CalendarDays, Check, Clock } from "lucide-react";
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
import {
  ActionDock,
  formatFeeDisplay,
  MonogramBadge,
} from "@/components/category-layouts/shared";

interface CardGridLayoutProps {
  mode: "category" | "archive";
  category?: RecordCategory;
  records: RecordDTO[];
  copiedKey: string | null;
  onCopy: (key: string, value: string) => void;
  onSelectRecord: (record: RecordDTO) => void;
  onEdit: (record: RecordDTO) => void;
  onQuickEditCredentials?: (
    record: RecordDTO,
    focusField: QuickCredentialField
  ) => void;
}

interface CardTile {
  label: string;
  value: string;
  accent?: "green" | "default";
}

function getCardMeta(
  rec: RecordDTO,
  mode: "category" | "archive",
  category?: RecordCategory
): {
  badgeText: string | null;
  badgeCls: string;
  badgeIcon: "alert" | "clock" | "calendar" | "check" | null;
  borderCls: string;
  tiles: [CardTile, CardTile, CardTile];
  footerLabel: string;
  footerValue: string;
  calloutText: string | null;
  calloutCls: string;
  showCredentials: boolean;
  showGptApply: boolean;
} {
  const fee = formatFeeDisplay(rec.fees);
  const pay = rec.payLevel?.trim() || "—";
  const posts = rec.vacancies?.trim() || "—";
  const notif = rec.notificationNumber?.trim() || "—";

  if (mode === "archive") {
    return {
      badgeText: rec.originalCategory
        ? CATEGORY_LABELS[rec.originalCategory]
        : "Archived",
      badgeCls: "bg-[#f1f5f9] text-[#475569]",
      badgeIcon: null,
      borderCls: "border-[#e2e8f0]",
      tiles: [
        { label: "Pay", value: pay },
        { label: "Posts", value: posts },
        {
          label: "Fee",
          value: fee.label,
          accent: fee.isFree ? "green" : "default",
        },
      ],
      footerLabel: "Archived On",
      footerValue: rec.archivedAt
        ? new Date(rec.archivedAt).toLocaleDateString()
        : "—",
      calloutText: null,
      calloutCls: "",
      showCredentials: true,
      showGptApply: false,
    };
  }

  if (category === "UPCOMING_EXAM") {
    const countdown = getDeadlineUrgency(rec.examDateExact);
    const passed = isPastExactDate(rec.examDateExact);
    const duration = formatExamDuration(rec.duration) || "—";
    return {
      badgeText: rec.examDateExact
        ? passed
          ? "Done"
          : countdown.diffDays === 0
          ? "Exam today"
          : countdown.label
        : null,
      badgeCls: passed
        ? "govtrack-badge-normal bg-[#d1fae5] text-[#065f46]"
        : countdown.urgency === "urgent"
        ? "govtrack-badge-urgent bg-[#dc2626] text-white"
        : countdown.urgency === "warning"
        ? "govtrack-badge-warning bg-[#f59e0b] text-[#111827]"
        : "bg-[#dbeafe] text-[#1e40af]",
      badgeIcon: passed
        ? "check"
        : countdown.urgency === "urgent"
        ? "alert"
        : "calendar",
      borderCls:
        !passed && countdown.urgency === "urgent" && rec.examDateExact
          ? "border-[#fda4af]"
          : !passed && countdown.urgency === "warning" && rec.examDateExact
          ? "border-[#fde047]"
          : "border-[#e2e8f0]",
      tiles: [
        { label: "Pay", value: pay },
        { label: "Duration", value: duration },
        { label: "Posts", value: posts },
      ],
      footerLabel: "Exam Date",
      footerValue:
        formatDisplayDate(rec.examDateExact, rec.examDateText) || "TBA",
      calloutText: null,
      calloutCls: "",
      showCredentials: true,
      showGptApply: false,
    };
  }

  if (category === "WAITING_FOR_RESULTS") {
    return {
      badgeText: rec.nextStage?.trim() || null,
      badgeCls: "bg-[#ede9fe] text-[#5b21b6]",
      badgeIcon: null,
      borderCls: "border-[#e2e8f0]",
      tiles: [
        { label: "Pay", value: pay },
        { label: "Notif No.", value: notif },
        {
          label: "Exam Date",
          value: formatDisplayDate(rec.examDateExact, rec.examDateText) || "—",
        },
      ],
      footerLabel: "Expected",
      footerValue:
        formatDisplayDate(rec.expectedDateExact, rec.expectedDateText) ||
        "Unknown",
      calloutText: null,
      calloutCls: "",
      showCredentials: true,
      showGptApply: false,
    };
  }

  if (category === "DECLARED_RESULTS") {
    return {
      badgeText: "Declared",
      badgeCls: "govtrack-badge-normal bg-[#d1fae5] text-[#065f46]",
      badgeIcon: "check",
      borderCls: "border-[#a7f3d0]",
      tiles: [
        { label: "Pay", value: pay },
        { label: "Notif No.", value: notif },
        { label: "Posts", value: posts },
      ],
      footerLabel: "Result Date",
      footerValue:
        formatDisplayDate(rec.resultDateExact, rec.resultDateText) || "—",
      calloutText: rec.result?.trim() || null,
      calloutCls: "bg-[#ecfdf5] text-[#065f46]",
      showCredentials: true,
      showGptApply: false,
    };
  }

  if (category === "NOTIFICATION_TO_COME") {
    return {
      badgeText: "Expected",
      badgeCls: "bg-[#fff7ed] text-[#b45309] border border-[#fde68a]",
      badgeIcon: "clock",
      borderCls: "border-[#e2e8f0]",
      tiles: [
        { label: "Pay", value: pay },
        { label: "Posts", value: posts },
        {
          label: "Fee",
          value: fee.label,
          accent: fee.isFree ? "green" : "default",
        },
      ],
      footerLabel: "Expected Date",
      footerValue:
        formatDisplayDate(rec.expectedDateExact, rec.expectedDateText) || "TBA",
      calloutText: null,
      calloutCls: "",
      showCredentials: false,
      showGptApply: false,
    };
  }

  if (category === "REJECTED_POSTS") {
    return {
      badgeText: "Rejected",
      badgeCls: "bg-[#ffe4e6] text-[#9f1239]",
      badgeIcon: null,
      borderCls: "border-[#fecaca]",
      tiles: [
        { label: "Pay", value: pay },
        { label: "Posts", value: posts },
        {
          label: "Fee",
          value: fee.label,
          accent: fee.isFree ? "green" : "default",
        },
      ],
      footerLabel: "Closing Date",
      footerValue:
        formatDisplayDate(rec.closingDateExact, rec.closingDateText) || "—",
      calloutText: rec.rejectionReason?.trim() || null,
      calloutCls: "bg-[#ffe4e6] text-[#9f1239]",
      showCredentials: false,
      showGptApply: false,
    };
  }

  // Default: TO_APPLY
  const deadline = getDeadlineUrgency(rec.closingDateExact);
  return {
    badgeText: rec.closingDateExact ? deadline.label : null,
    badgeCls:
      deadline.urgency === "urgent"
        ? "govtrack-badge-urgent bg-[#dc2626] text-white"
        : deadline.urgency === "warning"
        ? "govtrack-badge-warning bg-[#f59e0b] text-[#111827]"
        : "govtrack-badge-normal bg-[#e2e8f0] text-[#334155]",
    badgeIcon: deadline.urgency === "urgent" ? "alert" : "clock",
    borderCls:
      deadline.urgency === "urgent" && rec.closingDateExact
        ? "border-[#fda4af]"
        : deadline.urgency === "warning" && rec.closingDateExact
        ? "border-[#fde047]"
        : "border-[#e2e8f0]",
    tiles: [
      { label: "Pay", value: pay },
      { label: "Posts", value: posts },
      {
        label: "Fee",
        value: fee.label,
        accent: fee.isFree ? "green" : "default",
      },
    ],
    footerLabel: "Last Date",
    footerValue:
      formatDisplayDate(rec.closingDateExact, rec.closingDateText) || "—",
    calloutText: null,
    calloutCls: "",
    showCredentials: true,
    showGptApply: true,
  };
}

export function CardGridLayout({
  mode,
  category,
  records,
  copiedKey,
  onCopy,
  onSelectRecord,
  onEdit,
  onQuickEditCredentials,
}: CardGridLayoutProps) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {records.map((rec) => {
        const meta = getCardMeta(rec, mode, category);
        return (
          <article
            key={rec.id}
            role="button"
            tabIndex={0}
            onClick={() => onSelectRecord(rec)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelectRecord(rec);
              }
            }}
            className={`group flex cursor-pointer flex-col rounded-2xl border bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md ${meta.borderCls}`}
          >
            {/* Top Row: Monogram + Institute/Post + Badge */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <MonogramBadge institute={rec.institute} />
                <div className="min-w-0">
                  <h3 className="truncate text-[15px] font-bold text-[#0F172A]">
                    {rec.institute}
                  </h3>
                  <p className="truncate text-xs text-[#64748b]">{rec.post}</p>
                </div>
              </div>
              {meta.badgeText && (
                <span
                  className={`inline-flex max-w-[130px] shrink-0 items-center gap-1 truncate rounded-full px-2 py-0.5 text-[11px] font-semibold ${meta.badgeCls}`}
                >
                  {meta.badgeIcon === "alert" && <AlertCircle size={11} />}
                  {meta.badgeIcon === "clock" && <Clock size={11} />}
                  {meta.badgeIcon === "calendar" && <CalendarDays size={11} />}
                  {meta.badgeIcon === "check" && <Check size={11} />}
                  <span className="truncate">{meta.badgeText}</span>
                </span>
              )}
            </div>

            {/* Optional Callout (Rejection Reason / Result Summary) */}
            {meta.calloutText && (
              <p
                className={`mt-3 line-clamp-2 rounded-xl px-2.5 py-1.5 text-[11px] font-medium leading-snug ${meta.calloutCls}`}
              >
                {meta.calloutText}
              </p>
            )}

            {/* Middle Row: 3 Mini Stat Tiles */}
            <div className="mt-4 grid grid-cols-3 gap-2">
              {meta.tiles.map((tile) => (
                <div
                  key={tile.label}
                  className="rounded-xl bg-[#f8fafc] px-2.5 py-2"
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-[#64748b]">
                    {tile.label}
                  </p>
                  <p
                    className={`mt-0.5 truncate text-xs font-bold tabular-nums ${
                      tile.accent === "green"
                        ? "text-[#059669]"
                        : "text-[#0F172A]"
                    }`}
                  >
                    {tile.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Footer: Key Date + Action Dock */}
            <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#e2e8f0] pt-3">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#64748b]">
                  {meta.footerLabel}
                </p>
                <p className="truncate text-xs font-semibold tabular-nums text-[#0F172A]">
                  {meta.footerValue}
                </p>
              </div>

              <ActionDock
                record={rec}
                copiedKey={copiedKey}
                onCopy={onCopy}
                onEdit={onEdit}
                onQuickEditCredentials={onQuickEditCredentials}
                showCredentials={meta.showCredentials}
                showGptApply={meta.showGptApply}
              />
            </div>
          </article>
        );
      })}
    </div>
  );
}

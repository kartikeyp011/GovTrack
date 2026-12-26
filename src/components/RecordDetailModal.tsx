"use client";

import { useEffect, useState } from "react";
import {
  Archive,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  History,
  Pencil,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  formatDisplayDate,
  getDeadlineUrgency,
  type ChangeHistoryDTO,
  type RecordCategory,
  type RecordDTO,
} from "@/lib/types";

interface RecordDetailModalProps {
  record: RecordDTO | null;
  onClose: () => void;
  onEdit: (record: RecordDTO) => void;
  onMove: (record: RecordDTO, targetCategory: RecordCategory) => void;
  onArchive: (record: RecordDTO) => void;
  onRestore: (record: RecordDTO) => void;
  onRequestDelete: (record: RecordDTO) => void;
  onRevert?: (record: RecordDTO, historyId: string) => Promise<void> | void;
}

export function RecordDetailModal({
  record,
  onClose,
  onEdit,
  onMove,
  onArchive,
  onRestore,
  onRequestDelete,
  onRevert,
}: RecordDetailModalProps) {
  const [loadedHistory, setLoadedHistory] = useState<{
    recordId: string;
    items: ChangeHistoryDTO[];
  } | null>(null);
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(
    null
  );
  const [revertingId, setRevertingId] = useState<string | null>(null);

  useEffect(() => {
    if (!record) return;
    let active = true;
    fetch(`/api/records/${record.id}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.history) {
          setLoadedHistory({
            recordId: record.id,
            items: data.history as ChangeHistoryDTO[],
          });
        }
      })
      .catch(() => {
        if (active) {
          setLoadedHistory({ recordId: record.id, items: [] });
        }
      });

    return () => {
      active = false;
    };
  }, [record]);

  useEffect(() => {
    if (!record) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [record, onClose]);

  if (!record) return null;

  const loadingHistory = loadedHistory?.recordId !== record.id;
  const history = loadedHistory?.recordId === record.id ? loadedHistory.items : [];
  const historyOpen = expandedHistoryId === record.id;

  const categoryBadgeCls =
    record.category === "TO_APPLY"
      ? "border border-[#eab308] bg-[#fef08a] text-[#111827]"
      : record.category === "UPCOMING_EXAM"
      ? "border border-[#93c5fd] bg-[#dbeafe] text-[#1e40af]"
      : record.category === "WAITING_FOR_RESULTS"
      ? "border border-[#c4b5fd] bg-[#ede9fe] text-[#6d28d9]"
      : "border border-[#d1d5db] bg-[#f3f4f6] text-[#111827]";

  const urgencyInfo =
    record.category === "TO_APPLY" && record.closingDateExact
      ? getDeadlineUrgency(record.closingDateExact)
      : record.category === "UPCOMING_EXAM" && record.examDateExact
      ? getDeadlineUrgency(record.examDateExact)
      : null;

  const urgencyBadgeCls =
    urgencyInfo?.urgency === "urgent"
      ? "bg-[#ef4444] text-white"
      : urgencyInfo?.urgency === "warning"
      ? record.category === "UPCOMING_EXAM"
        ? "bg-[#2563eb] text-white"
        : "bg-[#f59e0b] text-white"
      : "bg-[#e5e7eb] text-[#374151]";

  const metricTiles: Array<{ label: string; value: string }> = [
    { label: "Pay Level", value: record.payLevel?.trim() || "—" },
    { label: "Vacancies", value: record.vacancies?.trim() || "—" },
    {
      label: "Fees",
      value:
        record.fees === "0"
          ? "Free (₹0)"
          : record.fees?.trim() || "—",
    },
  ];

  const scheduleFields: Array<{ label: string; value: string | null }> = [
    { label: "Notification PDF No.", value: record.notificationNumber },
    { label: "User ID", value: record.userId },
    { label: "Password", value: record.password },
    { label: "ID Used", value: record.idUsed },
    {
      label: "Expected Date / Timeline",
      value: formatDisplayDate(record.expectedDateExact, record.expectedDateText) || null,
    },
    {
      label: "Start Date",
      value: formatDisplayDate(record.startDateExact, record.startDateText) || null,
    },
    {
      label: "Closing Date",
      value: formatDisplayDate(record.closingDateExact, record.closingDateText) || null,
    },
    {
      label: "Exam Date",
      value: formatDisplayDate(record.examDateExact, record.examDateText) || null,
    },
    { label: "Duration", value: record.duration },
    { label: "Next Stage After Result", value: record.nextStage },
    {
      label: "Result Date",
      value: formatDisplayDate(record.resultDateExact, record.resultDateText) || null,
    },
  ].filter((f) => f.value && f.value.trim().length > 0);

  const multilineFields: Array<{ label: string; value: string | null }> = [
    { label: "Result", value: record.result },
    { label: "Rejection Reason", value: record.rejectionReason },
    { label: "Syllabus", value: record.syllabus },
    { label: "Notes", value: record.notes },
  ].filter((f) => f.value && f.value.trim().length > 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#e5ddd2] bg-[#fcfaf7] text-[#111827] shadow-2xl">
        {/* Header */}
        <div className="border-b border-[#e9dfd2] bg-[#f7f2ea] px-5 py-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${categoryBadgeCls}`}
              >
                {CATEGORY_LABELS[record.category]}
              </span>
              {urgencyInfo && (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${urgencyBadgeCls}`}
                >
                  {record.category === "UPCOMING_EXAM"
                    ? urgencyInfo.label === "Closes today"
                      ? "Exam today"
                      : urgencyInfo.label.replace("Due in ", "In ")
                    : urgencyInfo.label}
                </span>
              )}
              {record.isArchived && (
                <span className="rounded-full bg-[#fee2e2] px-2.5 py-0.5 text-[11px] font-semibold text-[#b91c1c]">
                  Archived
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close details"
              className="rounded-lg p-1 text-[#6b7280] transition hover:bg-[#e9dfd2] hover:text-[#111827]"
            >
              <X size={18} />
            </button>
          </div>

          {/* Institute + Post on same row, Archive & Delete icons on right end */}
          <div className="mt-2.5 flex items-center justify-between gap-3">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
              <h2
                id="detail-modal-title"
                className="text-xl font-bold tracking-tight text-[#111827]"
              >
                {record.institute}
              </h2>
              <span className="text-sm font-medium text-[#4b5563]">
                {record.post}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {!record.isArchived ? (
                <button
                  type="button"
                  onClick={() => onArchive(record)}
                  title="Archive record"
                  aria-label="Archive record"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#e5ddd2] bg-white text-[#4b5563] transition hover:bg-[#f2ece3] hover:text-[#111827]"
                >
                  <Archive size={15} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onRestore(record)}
                  title="Restore record"
                  aria-label="Restore record"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#a7f3d0] bg-[#d1fae5] text-[#065f46] transition hover:bg-[#a7f3d0]"
                >
                  <RotateCcw size={15} />
                </button>
              )}
              <button
                type="button"
                onClick={() => onRequestDelete(record)}
                title="Delete record"
                aria-label="Delete record"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#fecaca] bg-[#fef2f2] text-[#dc2626] transition hover:bg-[#fee2e2]"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Single Compact Bar: Move to Upcoming Exam + Edit */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {!record.isArchived && record.category === "TO_APPLY" && (
                <button
                  type="button"
                  onClick={() => onMove(record, "UPCOMING_EXAM")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#dbeafe] px-3.5 py-2 text-xs font-semibold text-[#1e40af] transition hover:bg-[#bfdbfe]"
                >
                  Move to Upcoming Exam <ArrowRight size={13} />
                </button>
              )}

              {!record.isArchived && record.category === "UPCOMING_EXAM" && (
                <button
                  type="button"
                  onClick={() => onMove(record, "WAITING_FOR_RESULTS")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#ede9fe] px-3.5 py-2 text-xs font-semibold text-[#5b21b6] transition hover:bg-[#ddd6fe]"
                >
                  Move to Waiting for Results <ArrowRight size={13} />
                </button>
              )}

              {!record.isArchived &&
                record.category !== "TO_APPLY" &&
                record.category !== "UPCOMING_EXAM" && (
                  <select
                    aria-label="Move to category"
                    value={record.category}
                    onChange={(e) => {
                      const target = e.target.value as RecordCategory;
                      if (target !== record.category) {
                        onMove(record, target);
                      }
                    }}
                    className="rounded-xl border border-[#d7cbbd] bg-white px-3 py-2 text-xs font-medium text-[#111827]"
                  >
                    {CATEGORY_ORDER.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat === record.category
                          ? `Category: ${CATEGORY_LABELS[cat]}`
                          : `Move to ${CATEGORY_LABELS[cat]}`}
                      </option>
                    ))}
                  </select>
                )}

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(record);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#111827] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-black"
              >
                <Pencil size={13} /> Edit
              </button>
            </div>

            {(record.notificationUrl || record.applicationUrl) && (
              <div className="flex flex-wrap items-center gap-2">
                {record.notificationUrl && (
                  <a
                    href={record.notificationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#d1d5db] bg-white px-3 py-2 text-xs font-medium text-[#111827] transition hover:bg-[#f3f4f6]"
                  >
                    Notification PDF <ExternalLink size={12} />
                  </a>
                )}
                {record.applicationUrl && (
                  <a
                    href={record.applicationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#34d399] bg-[#d1fae5] px-3 py-2 text-xs font-medium text-[#065f46] transition hover:bg-[#a7f3d0]"
                  >
                    Apply Portal <ExternalLink size={12} />
                  </a>
                )}
              </div>
            )}
          </div>

          {/* 3-Tile Key Metrics Row */}
          <div className="grid grid-cols-3 gap-2.5">
            {metricTiles.map((tile) => (
              <div
                key={tile.label}
                className="rounded-xl border border-[#e5ddd2] bg-white px-3.5 py-2.5"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6b7280]">
                  {tile.label}
                </p>
                <p className="mt-1 truncate text-sm font-bold text-[#111827]">
                  {tile.value}
                </p>
              </div>
            ))}
          </div>

          {/* Dates, Schedule & Details */}
          {(scheduleFields.length > 0 || multilineFields.length > 0) && (
            <div className="space-y-3 rounded-2xl border border-[#e5ddd2] bg-white p-4">
              {scheduleFields.length > 0 && (
                <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {scheduleFields.map((f) => (
                    <div key={f.label}>
                      <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#6b7280]">
                        {f.label}
                      </dt>
                      <dd className="mt-0.5 text-sm font-medium text-[#111827]">
                        {f.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}

              {multilineFields.map((f) => (
                <div
                  key={f.label}
                  className="rounded-xl border border-[#eee8df] bg-[#faf7f1] p-3"
                >
                  <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#6b7280]">
                    {f.label}
                  </dt>
                  <dd className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-[#111827]">
                    {f.value}
                  </dd>
                </div>
              ))}
            </div>
          )}

          {/* Collapsible Change History (collapsed by default) */}
          <div className="rounded-2xl border border-[#e5ddd2] bg-white">
            <button
              type="button"
              onClick={() =>
                setExpandedHistoryId((prev) =>
                  prev === record.id ? null : record.id
                )
              }
              aria-expanded={historyOpen}
              className="flex w-full items-center justify-between px-4 py-3 text-left transition hover:bg-[#faf7f1]"
            >
              <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#4b5563]">
                <History size={14} />
                Change History
                {!loadingHistory && (
                  <span className="rounded-full bg-[#f3f4f6] px-2 py-0.5 text-[10px] font-semibold text-[#374151]">
                    {history.length}
                  </span>
                )}
              </span>
              {historyOpen ? (
                <ChevronDown size={15} className="text-[#6b7280]" />
              ) : (
                <ChevronRight size={15} className="text-[#6b7280]" />
              )}
            </button>

            {historyOpen && (
              <div className="border-t border-[#eee8df] px-4 py-3">
                {loadingHistory ? (
                  <p className="text-xs text-[#6b7280]">Loading history...</p>
                ) : history.length === 0 ? (
                  <p className="text-xs text-[#6b7280]">
                    No history entries yet.
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {history.map((h) => {
                      const canRevert =
                        Boolean(onRevert) &&
                        (((h.operation === "UPDATE" ||
                          h.operation === "CATEGORY_CHANGE") &&
                          Boolean(h.changesJson)) ||
                          h.operation === "ARCHIVE" ||
                          h.operation === "RESTORE");

                      return (
                        <li
                          key={h.id}
                          className="border-l-2 border-[#d7cbbd] pl-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#111827]">
                              {h.operation}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] text-[#6b7280]">
                                {new Date(h.createdAt).toLocaleString()}
                              </span>
                              {canRevert && (
                                <button
                                  type="button"
                                  disabled={revertingId === h.id}
                                  onClick={async () => {
                                    if (!onRevert) return;
                                    setRevertingId(h.id);
                                    try {
                                      await onRevert(record, h.id);
                                      const res = await fetch(
                                        `/api/records/${record.id}`
                                      );
                                      if (res.ok) {
                                        const data = await res.json();
                                        if (data?.history) {
                                          setLoadedHistory({
                                            recordId: record.id,
                                            items:
                                              data.history as ChangeHistoryDTO[],
                                          });
                                        }
                                      }
                                    } finally {
                                      setRevertingId(null);
                                    }
                                  }}
                                  title="Revert this change"
                                  className="inline-flex items-center gap-1 rounded-md border border-[#d7cbbd] bg-[#faf7f1] px-2 py-0.5 text-[11px] font-medium text-[#111827] transition hover:bg-[#f2ece3] disabled:opacity-50"
                                >
                                  <RotateCcw size={11} />
                                  {revertingId === h.id
                                    ? "Reverting..."
                                    : "Revert"}
                                </button>
                              )}
                            </div>
                          </div>
                          <p className="mt-0.5 text-xs text-[#4b5563]">
                            {h.summary}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Subtle Metadata Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[#6b7280]">
            <div className="flex flex-wrap gap-3">
              <span>
                Created: {new Date(record.createdAt).toLocaleString()}
              </span>
              <span>
                Updated: {new Date(record.updatedAt).toLocaleString()}
              </span>
              {record.originalCategory && (
                <span>
                  Original: {CATEGORY_LABELS[record.originalCategory]}
                </span>
              )}
            </div>
            <span className="font-mono text-[10px] text-[#9ca3af]">
              ID: {record.id}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

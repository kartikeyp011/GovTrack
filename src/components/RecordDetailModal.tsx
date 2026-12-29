"use client";

import { useEffect, useState } from "react";
import {
  Archive,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Eye,
  FolderOpen,
  History,
  Loader2,
  Pencil,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  formatDisplayDate,
  type ChangeHistoryDTO,
  type RecordCategory,
  type RecordDTO,
} from "@/lib/types";
import {
  buildExamApplyGuidePrompt,
  openChatGptWithPrompt,
} from "@/lib/gptUpdates";
import { OpenAiIcon } from "@/components/OpenAiIcon";

interface RecordDetailModalProps {
  record: RecordDTO | null;
  closing?: boolean;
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
  closing = false,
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
  const [showAllDetailsId, setShowAllDetailsId] = useState<string | null>(null);
  const [revertingId, setRevertingId] = useState<string | null>(null);
  const [folderStatus, setFolderStatus] = useState<{
    recordId: string;
    state: "opening" | "opened" | "error";
  } | null>(null);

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
  const showAllDetails = showAllDetailsId === record.id;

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

  const allScheduleFields: Array<{ label: string; value: string | null }> = [
    ...(showAllDetails
      ? [{ label: "Current Section", value: CATEGORY_LABELS[record.category] }]
      : []),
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
    ...(showAllDetails
      ? [
          { label: "Notification PDF Link", value: record.notificationUrl },
          { label: "Application Portal Link", value: record.applicationUrl },
        ]
      : []),
  ];

  const scheduleFields = showAllDetails
    ? allScheduleFields
    : allScheduleFields.filter((f) => f.value && f.value.trim().length > 0);

  const allMultilineFields: Array<{ label: string; value: string | null }> = [
    { label: "Result", value: record.result },
    { label: "Rejection Reason", value: record.rejectionReason },
    { label: "Syllabus", value: record.syllabus },
    { label: "Notes", value: record.notes },
  ];

  const multilineFields = showAllDetails
    ? allMultilineFields
    : allMultilineFields.filter((f) => f.value && f.value.trim().length > 0);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 transition-opacity duration-200 sm:p-6 ${
        closing ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !closing) onClose();
      }}
    >
      <div
        className={`flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#e5ddd2] bg-[#fcfaf7] text-[#111827] shadow-2xl transition-all duration-200 ${
          closing ? "scale-95 opacity-0" : "scale-100 opacity-100"
        }`}
      >
        {/* Header */}
        <div className="border-b border-[#e9dfd2] bg-[#f7f2ea] px-5 py-4">
          {/* Institute + Post on same row, Archive & Delete icons + Close on right end */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
              <h2
                id="detail-modal-title"
                className="text-xl font-bold tracking-tight text-[#111827]"
              >
                {record.institute}
              </h2>
              <span className="text-sm font-semibold text-[#4b5563]">
                {record.post}
              </span>
              {record.isArchived && (
                <span className="rounded-full bg-[#fee2e2] px-2.5 py-0.5 text-[11px] font-semibold text-[#b91c1c]">
                  Archived
                </span>
              )}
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
              <button
                type="button"
                onClick={onClose}
                aria-label="Close details"
                className="ml-1 rounded-lg p-1 text-[#6b7280] transition hover:bg-[#e9dfd2] hover:text-[#111827]"
              >
                <X size={18} />
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Single Compact Bar: Prominent Move Button + Edit */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {!record.isArchived && record.category === "TO_APPLY" && (
                <button
                  type="button"
                  onClick={() => onMove(record, "UPCOMING_EXAM")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563eb] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#1d4ed8]"
                >
                  Move to Upcoming Exam <ArrowRight size={14} />
                </button>
              )}

              {!record.isArchived && record.category === "UPCOMING_EXAM" && (
                <button
                  type="button"
                  onClick={() => onMove(record, "WAITING_FOR_RESULTS")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#7c3aed] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#6d28d9]"
                >
                  Move to Waiting for Results <ArrowRight size={14} />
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
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#d1d5db] bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] transition hover:bg-[#f3f4f6]"
              >
                <Pencil size={13} /> Edit
              </button>

              <button
                type="button"
                onClick={() =>
                  setShowAllDetailsId((prev) =>
                    prev === record.id ? null : record.id
                  )
                }
                title={showAllDetails ? "Back to Default" : "See All Details"}
                aria-label={
                  showAllDetails ? "Back to Default" : "See All Details"
                }
                className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${
                  showAllDetails
                    ? "border-[#111827] bg-[#111827] text-white hover:bg-black"
                    : "border-[#d1d5db] bg-white text-[#374151] hover:bg-[#f3f4f6] hover:text-[#111827]"
                }`}
              >
                {showAllDetails ? (
                  <RotateCcw size={15} />
                ) : (
                  <Eye size={15} />
                )}
              </button>
              {record.category !== "REJECTED_POSTS" && (() => {
                const state =
                  folderStatus?.recordId === record.id
                    ? folderStatus.state
                    : "idle";
                return (
                  <button
                    type="button"
                    disabled={state === "opening"}
                    onClick={async () => {
                      const targetId = record.id;
                      setFolderStatus({ recordId: targetId, state: "opening" });
                      try {
                        const res = await fetch(
                          `/api/records/${targetId}/open-folder`,
                          { method: "POST" }
                        );
                        if (!res.ok) throw new Error("Failed");
                        setFolderStatus({ recordId: targetId, state: "opened" });
                        window.setTimeout(() => {
                          setFolderStatus((prev) =>
                            prev?.recordId === targetId &&
                            prev.state === "opened"
                              ? null
                              : prev
                          );
                        }, 2000);
                      } catch {
                        setFolderStatus({ recordId: targetId, state: "error" });
                        window.setTimeout(() => {
                          setFolderStatus((prev) =>
                            prev?.recordId === targetId &&
                            prev.state === "error"
                              ? null
                              : prev
                          );
                        }, 2000);
                      }
                    }}
                    title={
                      state === "opened"
                        ? "Folder opened"
                        : state === "error"
                        ? "Could not open folder"
                        : record.folderPath
                        ? `Open folder: ${record.folderPath}`
                        : "Open job folder in File Explorer"
                    }
                    aria-label={
                      state === "opened"
                        ? "Folder opened"
                        : state === "error"
                        ? "Could not open folder"
                        : "Open job folder in File Explorer"
                    }
                    className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border transition duration-150 active:scale-95 disabled:cursor-wait ${
                      state === "opened"
                        ? "border-[#16a34a] bg-[#16a34a] text-white"
                        : state === "error"
                        ? "border-[#dc2626] bg-[#fef2f2] text-[#dc2626]"
                        : state === "opening"
                        ? "border-[#16a34a] bg-[#bbf7d0] text-[#14532d]"
                        : "border-[#86efac] bg-[#f0fdf4] text-[#166534] hover:bg-[#dcfce7]"
                    }`}
                  >
                    {state === "opening" ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : state === "opened" ? (
                      <Check size={15} />
                    ) : state === "error" ? (
                      <X size={15} />
                    ) : (
                      <FolderOpen size={15} />
                    )}
                  </button>
                );
              })()}

              {record.category === "TO_APPLY" && (
                <button
                  type="button"
                  onClick={() =>
                    openChatGptWithPrompt(buildExamApplyGuidePrompt(record))
                  }
                  title="Ask ChatGPT step-by-step guide to apply"
                  aria-label="Ask ChatGPT step-by-step guide to apply"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d1d5db] bg-white text-[#111827] transition hover:bg-[#f3f4f6]"
                >
                  <OpenAiIcon className="h-4 w-4" />
                </button>
              )}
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
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#374151]">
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
                      <dt className="text-[11px] font-bold uppercase tracking-wide text-[#374151]">
                        {f.label}
                      </dt>
                      <dd className="mt-0.5 break-all text-sm font-medium text-[#111827]">
                        {f.value?.trim() || "—"}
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
                  <dt className="text-[11px] font-bold uppercase tracking-wide text-[#374151]">
                    {f.label}
                  </dt>
                  <dd className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-[#111827]">
                    {f.value?.trim() || "—"}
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
              <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#374151]">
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

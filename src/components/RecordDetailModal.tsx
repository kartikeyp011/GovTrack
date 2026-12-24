"use client";

import { useEffect, useState } from "react";
import {
  Archive,
  ArrowRight,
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
}

export function RecordDetailModal({
  record,
  onClose,
  onEdit,
  onMove,
  onArchive,
  onRestore,
  onRequestDelete,
}: RecordDetailModalProps) {
  const [loadedHistory, setLoadedHistory] = useState<{
    recordId: string;
    items: ChangeHistoryDTO[];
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

  const fields: Array<{ label: string; value: string | null; multiline?: boolean }> = [
    { label: "Notification Number", value: record.notificationNumber },
    { label: "Pay Level", value: record.payLevel },
    { label: "Vacancies", value: record.vacancies },
    { label: "Fees", value: record.fees },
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
    { label: "Result", value: record.result, multiline: true },
    { label: "Rejection Reason", value: record.rejectionReason, multiline: true },
    { label: "Syllabus", value: record.syllabus, multiline: true },
    { label: "Notes", value: record.notes, multiline: true },
  ];

  const populatedFields = fields.filter((f) => f.value && f.value.trim().length > 0);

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
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col border border-[#d7cbbd] bg-[#fcfaf7] text-[#292725] shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#e9dfd2] bg-[#f2ece3] px-5 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-[#242321] px-2 py-0.5 text-[10px] font-medium text-white">
                {CATEGORY_LABELS[record.category]}
              </span>
              {record.isArchived && (
                <span className="bg-[#f4c7c6] px-2 py-0.5 text-[10px] font-medium text-[#7a2320]">
                  Archived
                </span>
              )}
              <span className="text-[10px] text-[#756c61]">ID: {record.id}</span>
            </div>
            <h2 id="detail-modal-title" className="mt-2 text-lg font-semibold">
              {record.institute}
            </h2>
            <p className="text-xs text-[#51483f]">{record.post}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="p-1 text-[#756c61] hover:text-black"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Quick Actions Bar */}
          <div className="flex flex-wrap items-center gap-2 border border-[#e9dfd2] bg-white p-3">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(record);
              }}
              className="flex items-center gap-1.5 bg-[#242321] px-3 py-1.5 text-xs font-medium text-white hover:bg-black"
            >
              <Pencil size={13} /> Edit
            </button>

            {!record.isArchived ? (
              <>
                {record.category === "TO_APPLY" && (
                  <button
                    type="button"
                    onClick={() => onMove(record, "UPCOMING_EXAM")}
                    className="flex items-center gap-1.5 bg-[#f8e2b9] px-3 py-1.5 text-xs font-medium text-[#6b4810] hover:opacity-90"
                  >
                    Applied <ArrowRight size={13} /> Upcoming Exam
                  </button>
                )}

                {record.category === "UPCOMING_EXAM" && (
                  <button
                    type="button"
                    onClick={() => onMove(record, "WAITING_FOR_RESULTS")}
                    className="flex items-center gap-1.5 bg-[#d8d1fa] px-3 py-1.5 text-xs font-medium text-[#352a6b] hover:opacity-90"
                  >
                    Move <ArrowRight size={13} /> Waiting for Results
                  </button>
                )}

                <select
                  aria-label="Move to category"
                  value={record.category}
                  onChange={(e) => {
                    const target = e.target.value as RecordCategory;
                    if (target !== record.category) {
                      onMove(record, target);
                    }
                  }}
                  className="border border-[#d7cbbd] bg-[#f2ece3] px-2.5 py-1.5 text-xs text-[#292725]"
                >
                  {CATEGORY_ORDER.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat === record.category
                        ? `Category: ${CATEGORY_LABELS[cat]}`
                        : `Move to ${CATEGORY_LABELS[cat]}`}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => onArchive(record)}
                  className="flex items-center gap-1.5 border border-[#d7cbbd] bg-[#f2ece3] px-3 py-1.5 text-xs text-[#292725] hover:bg-[#e8dfd2]"
                >
                  <Archive size={13} /> Archive
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => onRestore(record)}
                className="flex items-center gap-1.5 bg-[#b9efdc] px-3 py-1.5 text-xs font-medium text-[#173b2e] hover:bg-[#a3e5ce]"
              >
                <RotateCcw size={13} /> Restore
              </button>
            )}

            <button
              type="button"
              onClick={() => onRequestDelete(record)}
              className="ml-auto flex items-center gap-1.5 border border-[#e3b2af] bg-[#fdeaea] px-3 py-1.5 text-xs text-[#a12823] hover:bg-[#fbd5d5]"
            >
              <Trash2 size={13} /> Delete
            </button>
          </div>

          {/* URLs */}
          {(record.notificationUrl || record.applicationUrl) && (
            <div className="flex flex-wrap gap-3">
              {record.notificationUrl && (
                <a
                  href={record.notificationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 border border-[#d7cbbd] bg-[#c8edf1] px-3 py-2 text-xs font-medium text-[#17373b] hover:opacity-90"
                >
                  Official Notification <ExternalLink size={13} />
                </a>
              )}
              {record.applicationUrl && (
                <a
                  href={record.applicationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 border border-[#d7cbbd] bg-[#b9efdc] px-3 py-2 text-xs font-medium text-[#173b2e] hover:opacity-90"
                >
                  Application Portal <ExternalLink size={13} />
                </a>
              )}
            </div>
          )}

          {/* All Stored Fields (including fields from previous categories) */}
          <div className="border border-[#e9dfd2] bg-white p-4">
            <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[#665f56]">
              Stored Record Fields
            </h3>
            {populatedFields.length === 0 ? (
              <p className="text-xs text-[#827b73]">
                No additional fields recorded yet.
              </p>
            ) : (
              <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {populatedFields.map((f) => (
                  <div
                    key={f.label}
                    className={f.multiline ? "sm:col-span-2" : ""}
                  >
                    <dt className="text-xs font-medium uppercase tracking-wide text-[#827b73]">
                      {f.label}
                    </dt>
                    <dd className="mt-1 whitespace-pre-wrap text-sm text-[#292725]">
                      {f.value}
                    </dd>
                  </div>
                ))}
              </dl>
            )}

            <div className="mt-4 flex flex-wrap gap-4 border-t border-[#eee8df] pt-3 text-[10px] text-[#827b73]">
              <span>
                Created: {new Date(record.createdAt).toLocaleString()}
              </span>
              <span>
                Updated: {new Date(record.updatedAt).toLocaleString()}
              </span>
              {record.originalCategory && (
                <span>
                  Original Category: {CATEGORY_LABELS[record.originalCategory]}
                </span>
              )}
            </div>
          </div>

          {/* Record Change History */}
          <div className="border border-[#e9dfd2] bg-white p-4">
            <div className="mb-3 flex items-center gap-2">
              <History size={14} className="text-[#665f56]" />
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#665f56]">
                Change History
              </h3>
            </div>
            {loadingHistory ? (
              <p className="text-xs text-[#827b73]">Loading history...</p>
            ) : history.length === 0 ? (
              <p className="text-xs text-[#827b73]">No history entries yet.</p>
            ) : (
              <ul className="space-y-2">
                {history.map((h) => (
                  <li
                    key={h.id}
                    className="border-l-2 border-[#d7cbbd] pl-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-[#292725]">
                        {h.operation}
                      </span>
                      <span className="text-[10px] text-[#827b73]">
                        {new Date(h.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#51483f]">
                      {h.summary}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

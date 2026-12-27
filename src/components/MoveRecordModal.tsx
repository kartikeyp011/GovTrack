"use client";

import { useEffect, useState } from "react";
import { ArrowRight, X } from "lucide-react";
import {
  CATEGORY_LABELS,
  ID_USED_OPTIONS,
  type RecordCategory,
  type RecordDTO,
} from "@/lib/types";

export interface MoveTarget {
  record: RecordDTO;
  targetCategory: RecordCategory;
}

interface MoveRecordModalProps {
  target: MoveTarget | null;
  onClose: () => void;
  onMoved: (updated: RecordDTO, targetCategory: RecordCategory) => void;
}

export function MoveRecordModal({
  target,
  onClose,
  onMoved,
}: MoveRecordModalProps) {
  const rec = target?.record;
  const dest = target?.targetCategory;

  const [userId, setUserId] = useState(rec?.userId ?? "");
  const [password, setPassword] = useState(rec?.password ?? "");
  const [idUsed, setIdUsed] = useState(rec?.idUsed ?? "");
  const [applicationUrl, setApplicationUrl] = useState(
    rec?.applicationUrl ?? ""
  );
  const [notificationUrl, setNotificationUrl] = useState(
    rec?.notificationUrl ?? ""
  );
  const [closingDate, setClosingDate] = useState(rec?.closingDateText ?? "");
  const [fees, setFees] = useState(rec?.fees ?? "");
  const [examDate, setExamDate] = useState(rec?.examDateText ?? "");
  const [duration, setDuration] = useState(rec?.duration ?? "");
  const [expectedDate, setExpectedDate] = useState(rec?.expectedDateText ?? "");
  const [nextStage, setNextStage] = useState(rec?.nextStage ?? "");
  const [resultDate, setResultDate] = useState(rec?.resultDateText ?? "");
  const [result, setResult] = useState(rec?.result ?? "");
  const [rejectionReason, setRejectionReason] = useState(
    rec?.rejectionReason ?? ""
  );
  const [notes, setNotes] = useState(rec?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!target) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [target, saving, onClose]);

  if (!target || !rec || !dest) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!rec || !dest) return;
    setErrorMsg(null);
    setSaving(true);

    const payload: Record<string, string> = {
      category: dest,
    };

    if (dest === "TO_APPLY") {
      payload.userId = userId;
      payload.password = password;
      payload.idUsed = idUsed;
      payload.applicationUrl = applicationUrl;
      payload.closingDate = closingDate;
      payload.fees = fees;
    } else if (dest === "UPCOMING_EXAM") {
      payload.userId = userId;
      payload.password = password;
      payload.idUsed = idUsed;
      payload.applicationUrl = applicationUrl;
      payload.examDate = examDate;
      payload.duration = duration;
    } else if (dest === "WAITING_FOR_RESULTS") {
      payload.expectedDate = expectedDate;
      payload.nextStage = nextStage;
      payload.userId = userId;
      payload.password = password;
      payload.applicationUrl = applicationUrl;
    } else if (dest === "DECLARED_RESULTS") {
      payload.resultDate = resultDate;
      payload.result = result;
      payload.nextStage = nextStage;
      payload.notes = notes;
    } else if (dest === "NOTIFICATION_TO_COME") {
      payload.expectedDate = expectedDate;
      payload.notificationUrl = notificationUrl;
      payload.notes = notes;
    } else if (dest === "REJECTED_POSTS") {
      payload.rejectionReason = rejectionReason;
      payload.notes = notes;
    }

    try {
      const res = await fetch(`/api/records/${rec.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to move record.");
        return;
      }
      onMoved(data.record as RecordDTO, dest);
      onClose();
    } catch {
      setErrorMsg("Network error while moving record.");
    } finally {
      setSaving(false);
    }
  }

  const inputCls =
    "w-full rounded-xl border border-[#d7cbbd] bg-white px-3 py-2 text-xs text-[#111827] outline-none focus:border-[#111827]";
  const labelCls = "mb-1 block text-xs font-medium text-[#374151]";

  const showCredentials =
    dest === "TO_APPLY" ||
    dest === "UPCOMING_EXAM" ||
    dest === "WAITING_FOR_RESULTS";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="move-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#e5ddd2] bg-[#fcfaf7] text-[#111827] shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#e9dfd2] bg-[#f7f2ea] px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#4b5563]">
              <span>{CATEGORY_LABELS[rec.category]}</span>
              <ArrowRight size={12} />
              <span className="rounded-full bg-[#111827] px-2 py-0.5 text-white">
                {CATEGORY_LABELS[dest]}
              </span>
            </div>
            <h2
              id="move-modal-title"
              className="mt-1.5 truncate text-base font-bold text-[#111827]"
            >
              {rec.institute} — {rec.post}
            </h2>
            <p className="mt-0.5 text-[11px] text-[#6b7280]">
              Add or update details for {CATEGORY_LABELS[dest]} (all fields optional).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1 text-[#6b7280] transition hover:bg-[#e9dfd2] hover:text-[#111827]"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 overflow-y-auto p-5">
          {errorMsg && (
            <div className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-xs text-[#b91c1c]">
              {errorMsg}
            </div>
          )}

          {dest === "TO_APPLY" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Closing Date (YYYY-MM-DD)</label>
                <input
                  value={closingDate}
                  onChange={(e) => setClosingDate(e.target.value)}
                  placeholder="e.g. 2027-01-15"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Fees</label>
                <input
                  value={fees}
                  onChange={(e) => setFees(e.target.value)}
                  placeholder="e.g. INR 500 or 0"
                  className={inputCls}
                />
              </div>
            </div>
          )}

          {dest === "UPCOMING_EXAM" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Exam Date (YYYY-MM-DD or text)</label>
                <input
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  placeholder="e.g. 2027-02-14 or Feb 2027"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Exam Duration / Pattern</label>
                <input
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="e.g. 90 mins · 100 Qs"
                  className={inputCls}
                />
              </div>
            </div>
          )}

          {dest === "WAITING_FOR_RESULTS" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Expected Result Date / Timeline</label>
                <input
                  value={expectedDate}
                  onChange={(e) => setExpectedDate(e.target.value)}
                  placeholder="e.g. 2027-03-10 or March 2027"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Next Stage After Result</label>
                <input
                  value={nextStage}
                  onChange={(e) => setNextStage(e.target.value)}
                  placeholder="e.g. Interview / Skill Test"
                  className={inputCls}
                />
              </div>
            </div>
          )}

          {dest === "DECLARED_RESULTS" && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>Result Date (YYYY-MM-DD)</label>
                  <input
                    value={resultDate}
                    onChange={(e) => setResultDate(e.target.value)}
                    placeholder="e.g. 2027-03-20"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Next Stage</label>
                  <input
                    value={nextStage}
                    onChange={(e) => setNextStage(e.target.value)}
                    placeholder="e.g. Document Verification"
                    className={inputCls}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Result / Score / Outcome</label>
                <textarea
                  rows={2}
                  value={result}
                  onChange={(e) => setResult(e.target.value)}
                  placeholder="Shortlisted / Marks / Cutoff..."
                  className={inputCls}
                />
              </div>
            </div>
          )}

          {dest === "NOTIFICATION_TO_COME" && (
            <div className="space-y-3">
              <div>
                <label className={labelCls}>Expected Timeline / Date</label>
                <input
                  value={expectedDate}
                  onChange={(e) => setExpectedDate(e.target.value)}
                  placeholder="e.g. Q2 2027 or 2027-04-01"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Notification PDF Link (URL)</label>
                <input
                  type="url"
                  value={notificationUrl}
                  onChange={(e) => setNotificationUrl(e.target.value)}
                  placeholder="https://..."
                  className={inputCls}
                />
              </div>
            </div>
          )}

          {dest === "REJECTED_POSTS" && (
            <div>
              <label className={labelCls}>Rejection / Ineligibility Reason</label>
              <textarea
                rows={2}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g. 3 yrs experience required..."
                className={inputCls}
              />
            </div>
          )}

          {showCredentials && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls}>User ID</label>
                <input
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="Portal User ID / Reg No."
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Password</label>
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Portal Password"
                  className={inputCls}
                />
              </div>
              {(dest === "TO_APPLY" || dest === "UPCOMING_EXAM") && (
                <div>
                  <label className={labelCls}>ID Used in Application</label>
                  <select
                    value={idUsed}
                    onChange={(e) => setIdUsed(e.target.value)}
                    className={inputCls}
                  >
                    <option value="">— Select ID —</option>
                    {ID_USED_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div
                className={
                  dest === "WAITING_FOR_RESULTS" ? "sm:col-span-2" : ""
                }
              >
                <label className={labelCls}>Application Link (URL)</label>
                <input
                  type="url"
                  value={applicationUrl}
                  onChange={(e) => setApplicationUrl(e.target.value)}
                  placeholder="https://..."
                  className={inputCls}
                />
              </div>
            </div>
          )}

          {(dest === "DECLARED_RESULTS" ||
            dest === "NOTIFICATION_TO_COME" ||
            dest === "REJECTED_POSTS") && (
            <div>
              <label className={labelCls}>Notes</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Additional notes..."
                className={inputCls}
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#d7cbbd] bg-[#f2ece3] px-4 py-2 text-xs font-medium text-[#374151] transition hover:bg-[#e8dfd2]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#111827] px-4 py-2 text-xs font-semibold text-white transition hover:bg-black disabled:opacity-60"
            >
              {saving ? "Moving..." : `Move to ${CATEGORY_LABELS[dest]}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

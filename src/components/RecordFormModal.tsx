"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, ChevronDown, ChevronUp, X } from "lucide-react";
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  ID_USED_OPTIONS,
  type DuplicateMatch,
  type RecordCategory,
  type RecordDTO,
} from "@/lib/types";

interface RecordFormModalProps {
  open: boolean;
  initialCategory: RecordCategory;
  editingRecord: RecordDTO | null;
  payLevelSuggestions: string[];
  onClose: () => void;
  onSaved: (record: RecordDTO) => void;
}

interface FormState {
  category: RecordCategory;
  institute: string;
  post: string;
  notificationNumber: string;
  payLevel: string;
  vacancies: string;
  fees: string;
  expectedDate: string;
  startDate: string;
  closingDate: string;
  examDate: string;
  resultDate: string;
  duration: string;
  nextStage: string;
  result: string;
  rejectionReason: string;
  syllabus: string;
  notificationUrl: string;
  applicationUrl: string;
  userId: string;
  password: string;
  idUsed: string;
  notes: string;
  isDirectApply: boolean;
}

function toInitialState(
  category: RecordCategory,
  record: RecordDTO | null
): FormState {
  if (!record) {
    return {
      category,
      institute: "",
      post: "",
      notificationNumber: "",
      payLevel: "",
      vacancies: "",
      fees: "",
      expectedDate: "",
      startDate: "",
      closingDate: "",
      examDate: "",
      resultDate: "",
      duration: "",
      nextStage: "",
      result: "",
      rejectionReason: "",
      syllabus: "",
      notificationUrl: "",
      applicationUrl: "",
      userId: "",
      password: "",
      idUsed: "",
      notes: "",
      isDirectApply: false,
    };
  }
  return {
    category: record.category,
    institute: record.institute,
    post: record.post,
    notificationNumber: record.notificationNumber ?? "",
    payLevel: record.payLevel ?? "",
    vacancies: record.vacancies ?? "",
    fees: record.fees ?? "",
    expectedDate: record.expectedDateText ?? "",
    startDate: record.startDateText ?? "",
    closingDate: record.closingDateText ?? "",
    examDate: record.examDateText ?? "",
    resultDate: record.resultDateText ?? "",
    duration: record.duration ?? "",
    nextStage: record.nextStage ?? "",
    result: record.result ?? "",
    rejectionReason: record.rejectionReason ?? "",
    syllabus: record.syllabus ?? "",
    notificationUrl: record.notificationUrl ?? "",
    applicationUrl: record.applicationUrl ?? "",
    userId: record.userId ?? "",
    password: record.password ?? "",
    idUsed: record.idUsed ?? "",
    notes: record.notes ?? "",
    isDirectApply: record.isDirectApply ?? false,
  };
}

export function RecordFormModal({
  open,
  initialCategory,
  editingRecord,
  payLevelSuggestions,
  onClose,
  onSaved,
}: RecordFormModalProps) {
  const [form, setForm] = useState<FormState>(() =>
    toInitialState(initialCategory, editingRecord)
  );
  const [showAllFields, setShowAllFields] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [duplicates, setDuplicates] = useState<DuplicateMatch[] | null>(null);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, saving, onClose]);

  if (!open) return null;

  const cat = form.category;
  const showField = {
    vacancies:
      showAllFields ||
      cat === "TO_APPLY" ||
      cat === "UPCOMING_EXAM" ||
      cat === "REJECTED_POSTS",
    fees: showAllFields || cat === "TO_APPLY" || cat === "REJECTED_POSTS",
    expectedDate:
      showAllFields ||
      cat === "NOTIFICATION_TO_COME" ||
      cat === "WAITING_FOR_RESULTS",
    startDate: showAllFields || cat === "TO_APPLY" || cat === "REJECTED_POSTS",
    closingDate:
      showAllFields || cat === "TO_APPLY" || cat === "REJECTED_POSTS",
    examDate: showAllFields || cat === "UPCOMING_EXAM",
    duration: showAllFields || cat === "UPCOMING_EXAM",
    resultDate: showAllFields || cat === "DECLARED_RESULTS",
    result: showAllFields || cat === "DECLARED_RESULTS",
    nextStage: showAllFields || cat === "WAITING_FOR_RESULTS",
    rejectionReason: showAllFields || cat === "REJECTED_POSTS",
    syllabus:
      showAllFields ||
      cat === "TO_APPLY" ||
      cat === "UPCOMING_EXAM" ||
      cat === "REJECTED_POSTS",
  };

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (duplicates) setDuplicates(null);
  }

  async function submitRecord(confirmDuplicate = false) {
    setErrorMsg(null);

    if (!form.institute.trim()) {
      setErrorMsg("Institute is required.");
      return;
    }
    if (!form.post.trim()) {
      setErrorMsg("Post / Exam is required.");
      return;
    }

    setSaving(true);
    try {
      const url = editingRecord
        ? `/api/records/${editingRecord.id}`
        : "/api/records";
      const method = editingRecord ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, confirmDuplicate }),
      });

      const data = await res.json();

      if (res.status === 409 && data.code === "DUPLICATE_WARNING") {
        setDuplicates((data.details as DuplicateMatch[]) ?? []);
        setErrorMsg(data.error ?? "Duplicate record found.");
        return;
      }

      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to save record.");
        return;
      }

      onSaved(data.record as RecordDTO);
      onClose();
    } catch {
      setErrorMsg("Network or server error while saving record.");
    } finally {
      setSaving(false);
    }
  }

  const inputCls =
    "w-full border border-[#d7cbbd] bg-white px-3 py-2 text-xs text-[#292725] outline-none focus:border-[#242321]";
  const labelCls = "mb-1 block text-[11px] font-medium text-[#51483f]";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="record-form-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col border border-[#d7cbbd] bg-[#fcfaf7] text-[#292725] shadow-xl">
        <div className="flex items-center justify-between border-b border-[#e9dfd2] bg-[#f2ece3] px-5 py-4">
          <div>
            <h2 id="record-form-title" className="text-base font-semibold">
              {editingRecord ? "Edit Recruitment Record" : "Add Recruitment Record"}
            </h2>
            <p className="mt-0.5 text-[11px] text-[#756c61]">
              Exact dates use YYYY-MM-DD; approximate timelines (e.g. &ldquo;Q2 2026&rdquo;) are preserved as text.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close form"
            className="p-1 text-[#756c61] hover:text-black"
          >
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitRecord(false);
          }}
          className="flex-1 space-y-5 overflow-y-auto p-5"
        >
          {errorMsg && (
            <div className="border border-[#d88b86] bg-[#fdeaea] p-3 text-xs text-[#7a2320]">
              <div className="flex items-start gap-2">
                <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                <div className="flex-1">
                  <p className="font-medium">{errorMsg}</p>
                  {duplicates && duplicates.length > 0 && (
                    <div className="mt-2 space-y-1 text-[11px]">
                      <p>Existing active matches:</p>
                      <ul className="list-disc pl-4">
                        {duplicates.map((d) => (
                          <li key={d.id}>
                            {d.institute} — {d.post} ({CATEGORY_LABELS[d.category]}
                            {d.notificationNumber ? `, ${d.notificationNumber}` : ""})
                          </li>
                        ))}
                      </ul>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void submitRecord(true)}
                        className="mt-2 bg-[#242321] px-3 py-1.5 text-[11px] font-medium text-white hover:bg-black"
                      >
                        {editingRecord ? "Save Anyway" : "Create Anyway"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Group 1: Core Identity */}
          <fieldset className="border border-[#e9dfd2] bg-white p-4">
            <legend className="px-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#665f56]">
              Core Details
            </legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Category *</label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    updateField("category", e.target.value as RecordCategory)
                  }
                  className={inputCls}
                >
                  {CATEGORY_ORDER.map((c) => (
                    <option key={c} value={c}>
                      {CATEGORY_LABELS[c]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Notification PDF No.</label>
                <input
                  value={form.notificationNumber}
                  onChange={(e) =>
                    updateField("notificationNumber", e.target.value)
                  }
                  placeholder="e.g. HRM/MT/M/2026-27/05"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Institute *</label>
                <input
                  required
                  value={form.institute}
                  onChange={(e) => updateField("institute", e.target.value)}
                  placeholder="e.g. RBI, ISRO, UPSC"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Post / Exam *</label>
                <input
                  required
                  value={form.post}
                  onChange={(e) => updateField("post", e.target.value)}
                  placeholder="e.g. Grade A Officer"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Pay Level</label>
                <input
                  list="govtrack-pay-levels"
                  value={form.payLevel}
                  onChange={(e) => updateField("payLevel", e.target.value)}
                  placeholder="Free text (e.g. Level 10)"
                  className={inputCls}
                />
                <datalist id="govtrack-pay-levels">
                  {payLevelSuggestions.map((lvl) => (
                    <option key={lvl} value={lvl} />
                  ))}
                </datalist>
              </div>
            </div>
          </fieldset>

          {/* Group 2: Category-specific Dates & Logistics */}
          <fieldset className="border border-[#e9dfd2] bg-white p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#665f56]">
                Dates &amp; Stage Details
              </span>
              <button
                type="button"
                onClick={() => setShowAllFields((prev) => !prev)}
                className="flex items-center gap-1 text-[11px] font-medium text-[#51483f] hover:text-black"
              >
                {showAllFields ? (
                  <>
                    Hide extra fields <ChevronUp size={13} />
                  </>
                ) : (
                  <>
                    Show all category fields <ChevronDown size={13} />
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {showField.vacancies && (
                <div>
                  <label className={labelCls}>Vacancies</label>
                  <input
                    value={form.vacancies}
                    onChange={(e) => updateField("vacancies", e.target.value)}
                    placeholder="e.g. 120"
                    className={inputCls}
                  />
                </div>
              )}
              {showField.fees && (
                <div>
                  <label className={labelCls}>Fees</label>
                  <input
                    value={form.fees}
                    onChange={(e) => updateField("fees", e.target.value)}
                    placeholder="e.g. ₹850 / Exempt"
                    className={inputCls}
                  />
                </div>
              )}
              {showField.expectedDate && (
                <div>
                  <label className={labelCls}>
                    {cat === "WAITING_FOR_RESULTS"
                      ? "Expected Timeline"
                      : "Expected Date"}
                  </label>
                  <input
                    value={form.expectedDate}
                    onChange={(e) => updateField("expectedDate", e.target.value)}
                    placeholder="YYYY-MM-DD or Q2 2026"
                    className={inputCls}
                  />
                </div>
              )}
              {showField.startDate && (
                <div>
                  <label className={labelCls}>Start Date</label>
                  <input
                    value={form.startDate}
                    onChange={(e) => updateField("startDate", e.target.value)}
                    placeholder="YYYY-MM-DD or text"
                    className={inputCls}
                  />
                </div>
              )}
              {showField.closingDate && (
                <div>
                  <label className={labelCls}>Closing Date</label>
                  <input
                    value={form.closingDate}
                    onChange={(e) => updateField("closingDate", e.target.value)}
                    placeholder="YYYY-MM-DD or text"
                    className={inputCls}
                  />
                </div>
              )}
              {showField.examDate && (
                <div>
                  <label className={labelCls}>Exam Date</label>
                  <input
                    value={form.examDate}
                    onChange={(e) => updateField("examDate", e.target.value)}
                    placeholder="YYYY-MM-DD or text"
                    className={inputCls}
                  />
                </div>
              )}
              {showField.duration && (
                <div>
                  <label className={labelCls}>Duration</label>
                  <input
                    value={form.duration}
                    onChange={(e) => updateField("duration", e.target.value)}
                    placeholder="e.g. 2 hours"
                    className={inputCls}
                  />
                </div>
              )}
              {showField.nextStage && (
                <div>
                  <label className={labelCls}>Next Stage After Result</label>
                  <input
                    value={form.nextStage}
                    onChange={(e) => updateField("nextStage", e.target.value)}
                    placeholder="e.g. Interview / Skill Test"
                    className={inputCls}
                  />
                </div>
              )}
              {showField.resultDate && (
                <div>
                  <label className={labelCls}>Result Date</label>
                  <input
                    value={form.resultDate}
                    onChange={(e) => updateField("resultDate", e.target.value)}
                    placeholder="YYYY-MM-DD or text"
                    className={inputCls}
                  />
                </div>
              )}
            </div>

            {showField.result && (
              <div className="mt-3">
                <label className={labelCls}>Result</label>
                <textarea
                  rows={2}
                  value={form.result}
                  onChange={(e) => updateField("result", e.target.value)}
                  placeholder="Outcome, marks gap, cutoff notes..."
                  className={inputCls}
                />
              </div>
            )}

            {showField.rejectionReason && (
              <div className="mt-3">
                <label className={labelCls}>Rejection Reason</label>
                <textarea
                  rows={2}
                  value={form.rejectionReason}
                  onChange={(e) =>
                    updateField("rejectionReason", e.target.value)
                  }
                  placeholder="Reason for skipping / rejection"
                  className={inputCls}
                />
              </div>
            )}

            {showField.syllabus && (
              <div className="mt-3">
                <label className={labelCls}>Syllabus</label>
                <textarea
                  rows={3}
                  value={form.syllabus}
                  onChange={(e) => updateField("syllabus", e.target.value)}
                  placeholder="Multiline syllabus topics..."
                  className={inputCls}
                />
              </div>
            )}
          </fieldset>

          {/* Group 3: Links, Credentials & Notes */}
          <fieldset className="border border-[#e9dfd2] bg-white p-4">
            <legend className="px-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#665f56]">
              Links, Credentials &amp; Notes
            </legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Notification PDF Link (URL)</label>
                <input
                  type="url"
                  value={form.notificationUrl}
                  onChange={(e) =>
                    updateField("notificationUrl", e.target.value)
                  }
                  placeholder="https://..."
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Application URL</label>
                <input
                  type="url"
                  value={form.applicationUrl}
                  onChange={(e) =>
                    updateField("applicationUrl", e.target.value)
                  }
                  placeholder="https://..."
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>User ID</label>
                <input
                  type="text"
                  value={form.userId}
                  onChange={(e) => updateField("userId", e.target.value)}
                  placeholder="Application portal User ID / Reg No."
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Password</label>
                <input
                  type="text"
                  value={form.password}
                  onChange={(e) => updateField("password", e.target.value)}
                  placeholder="Application portal Password"
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>ID Used in Application</label>
                <select
                  value={form.idUsed}
                  onChange={(e) => updateField("idUsed", e.target.value)}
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
            </div>
            <div className="mt-3">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#39352f]">
                <input
                  type="checkbox"
                  checked={form.isDirectApply}
                  onChange={(e) =>
                    updateField("isDirectApply", e.target.checked)
                  }
                  className="h-4 w-4 accent-[#242321]"
                />
                Applied via resume / email (no application form needed)
              </label>
            </div>
            <div className="mt-3">
              <label className={labelCls}>Notes</label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => updateField("notes", e.target.value)}
                placeholder="Additional personal notes..."
                className={inputCls}
              />
            </div>
          </fieldset>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="border border-[#d7cbbd] bg-[#f2ece3] px-4 py-2 text-xs font-medium text-[#39352f] hover:bg-[#e8dfd2]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="bg-[#242321] px-5 py-2 text-xs font-medium text-white hover:bg-black disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : editingRecord
                ? "Save Changes"
                : "Create Record"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

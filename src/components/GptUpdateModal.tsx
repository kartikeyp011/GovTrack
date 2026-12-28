"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy, ExternalLink, Sparkles, X } from "lucide-react";
import {
  buildGptPrompt,
  parseGptJsonResponse,
  type GptCheckCategory,
} from "@/lib/gptUpdates";
import { CATEGORY_LABELS, type RecordDTO } from "@/lib/types";

interface GptUpdateModalProps {
  category: GptCheckCategory | null;
  records: RecordDTO[];
  onClose: () => void;
  onApplied: (updatedCount: number) => void;
}

export function GptUpdateModal({
  category,
  records,
  onClose,
  onApplied,
}: GptUpdateModalProps) {
  const [copied, setCopied] = useState(false);
  const [pastedText, setPastedText] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [moveIds, setMoveIds] = useState<Set<string>>(new Set());
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);

  useEffect(() => {
    if (!category) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !applying) onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [category, applying, onClose]);

  const promptText = useMemo(() => {
    if (!category) return "";
    return buildGptPrompt(category, records);
  }, [category, records]);

  const recordsById = useMemo(() => {
    const map = new Map<string, RecordDTO>();
    for (const r of records) map.set(r.id, r);
    return map;
  }, [records]);

  const parsed = useMemo(() => {
    if (!category) {
      return { updates: [], skippedNoChangeCount: 0, error: null };
    }
    return parseGptJsonResponse(pastedText, recordsById, category);
  }, [pastedText, recordsById, category]);

  if (!category) return null;

  const targetCount = records.filter(
    (r) => !r.isArchived && r.category === category
  ).length;

  function handlePasteChange(nextText: string) {
    setPastedText(nextText);
    setApplyError(null);
    if (!category) return;
    const res = parseGptJsonResponse(nextText, recordsById, category);
    setSelectedIds(new Set(res.updates.map((u) => u.record.id)));
    setMoveIds(
      new Set(
        res.updates
          .filter((u) => Boolean(u.suggestedTargetCategory))
          .map((u) => u.record.id)
      )
    );
  }

  async function handleCopyPrompt() {
    try {
      await navigator.clipboard.writeText(promptText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  }

  async function handleApply() {
    if (!pastedText.trim() || parsed.error) return;

    const chosen = parsed.updates.filter((u) => selectedIds.has(u.record.id));
    if (chosen.length === 0) {
      onApplied(0);
      onClose();
      return;
    }

    setApplying(true);
    setApplyError(null);

    const payloadUpdates = chosen.map((u) => {
      const obj: Record<string, string> = { id: u.record.id };
      for (const d of u.diffs) {
        obj[d.field] = d.to;
      }
      if (u.suggestedTargetCategory && moveIds.has(u.record.id)) {
        obj.category = u.suggestedTargetCategory;
      }
      return obj;
    });

    try {
      const res = await fetch("/api/records/bulk-update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ updates: payloadUpdates }),
      });
      const data = await res.json();
      if (!res.ok) {
        setApplyError(data.error ?? "Failed to apply updates.");
        return;
      }
      onApplied(Number(data.updatedCount ?? chosen.length));
      onClose();
    } catch {
      setApplyError("Network error while applying updates.");
    } finally {
      setApplying(false);
    }
  }

  const chosenCount = parsed.updates.filter((u) =>
    selectedIds.has(u.record.id)
  ).length;
  const canApply =
    pastedText.trim().length > 0 && !parsed.error && !applying;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gpt-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#e5ddd2] bg-[#fcfaf7] text-[#111827] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#e9dfd2] bg-[#f7f2ea] px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-[#7c3aed]" />
              <h2
                id="gpt-modal-title"
                className="text-base font-bold text-[#111827]"
              >
                Paste ChatGPT Result — {CATEGORY_LABELS[category]}
              </h2>
              <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-[#374151]">
                {targetCount} records
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#4b5563]">
              <span>
                Prompt pre-filled in ChatGPT &amp; copied. Paste the JSON below.
              </span>
              <button
                type="button"
                onClick={() => void handleCopyPrompt()}
                className="inline-flex items-center gap-1 font-semibold text-[#5b21b6] hover:underline"
              >
                {copied ? <Check size={11} /> : <Copy size={11} />}
                {copied ? "Copied" : "Copy prompt again"}
              </button>
            </div>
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

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          <textarea
            autoFocus
            rows={7}
            value={pastedText}
            onChange={(e) => handlePasteChange(e.target.value)}
            placeholder='Paste the JSON array returned by ChatGPT here (e.g. [{"id": "...", "status": "..."}])'
            className="w-full rounded-xl border border-[#d7cbbd] bg-white p-3 font-mono text-xs text-[#111827] outline-none focus:border-[#111827]"
          />

          {parsed.error && (
            <p className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-xs text-[#b91c1c]">
              {parsed.error}
            </p>
          )}

          {applyError && (
            <p className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-xs text-[#b91c1c]">
              {applyError}
            </p>
          )}

          {!parsed.error &&
            pastedText.trim().length > 0 &&
            parsed.updates.length === 0 && (
              <p className="rounded-xl border border-[#e5e7eb] bg-white px-3 py-2 text-xs text-[#4b5563]">
                {parsed.skippedNoChangeCount > 0
                  ? `Parsed ${parsed.skippedNoChangeCount} record${
                      parsed.skippedNoChangeCount === 1 ? "" : "s"
                    } — ChatGPT reported "no_change" for all of them. Click Apply Updates to finish.`
                  : "No matching record updates found. Click Apply Updates to close."}
              </p>
            )}

          {parsed.updates.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-xs font-bold text-[#111827]">
                Preview Changes ({chosenCount} of {parsed.updates.length} selected)
              </p>
              {parsed.updates.map((u) => {
                const isChecked = selectedIds.has(u.record.id);
                const willMove = moveIds.has(u.record.id);
                return (
                  <div
                    key={u.record.id}
                    className={`rounded-xl border p-3 transition ${
                      isChecked
                        ? "border-[#c4b5fd] bg-white"
                        : "border-[#e5e7eb] bg-[#f9fafb] opacity-65"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            setSelectedIds((prev) => {
                              const next = new Set(prev);
                              if (e.target.checked) next.add(u.record.id);
                              else next.delete(u.record.id);
                              return next;
                            });
                          }}
                          className="h-4 w-4 accent-[#111827]"
                        />
                        <span className="text-xs font-bold text-[#111827]">
                          {u.record.institute} — {u.record.post}
                        </span>
                      </label>

                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-[#faf5ff] px-2 py-0.5 text-[10px] font-semibold text-[#5b21b6]">
                          {u.status}
                        </span>
                        {u.sourceUrl && (
                          <a
                            href={u.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2563eb] hover:underline"
                          >
                            Verify Source <ExternalLink size={11} />
                          </a>
                        )}
                      </div>
                    </div>

                    {u.diffs.length > 0 && (
                      <div className="mt-2 space-y-1 pl-6 text-xs">
                        {u.diffs.map((d) => (
                          <div
                            key={d.field}
                            className="flex flex-wrap items-baseline gap-1.5"
                          >
                            <span className="font-bold text-[#374151]">
                              {d.label}:
                            </span>
                            <span className="text-[#6b7280] line-through">
                              {d.from}
                            </span>
                            <span className="text-[#4b5563]">→</span>
                            <span className="font-semibold text-[#111827]">
                              {d.to}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {u.suggestedTargetCategory && (
                      <label className="mt-2 flex cursor-pointer items-center gap-2 pl-6 text-xs font-medium text-[#5b21b6]">
                        <input
                          type="checkbox"
                          checked={willMove}
                          onChange={(e) => {
                            setMoveIds((prev) => {
                              const next = new Set(prev);
                              if (e.target.checked) next.add(u.record.id);
                              else next.delete(u.record.id);
                              return next;
                            });
                          }}
                          className="h-3.5 w-3.5 accent-[#7c3aed]"
                        />
                        Also move to{" "}
                        {CATEGORY_LABELS[u.suggestedTargetCategory]}
                      </label>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-[#e9dfd2] bg-[#f7f2ea] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#d7cbbd] bg-white px-4 py-2 text-xs font-medium text-[#374151] transition hover:bg-[#f2ece3]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canApply}
            onClick={() => void handleApply()}
            className="rounded-xl bg-[#111827] px-4 py-2 text-xs font-semibold text-white transition hover:bg-black disabled:opacity-50"
          >
            {applying
              ? "Applying..."
              : chosenCount > 0
              ? `Apply ${chosenCount} Update${chosenCount === 1 ? "" : "s"}`
              : "Apply Updates"}
          </button>
        </div>
      </div>
    </div>
  );
}

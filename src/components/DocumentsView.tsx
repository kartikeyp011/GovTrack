"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  FolderOpen,
  Loader2,
  RefreshCw,
  X,
  XCircle,
  AlertTriangle,
  Eye,
  EyeOff,
} from "lucide-react";
import {
  CATEGORY_LABELS,
  type RecordCategory,
  type RecordDTO,
} from "@/lib/types";
import type { DocumentStatus, FolderDocumentInspection } from "@/lib/folders";

interface DocumentAuditItem extends FolderDocumentInspection {
  id: string;
  category: RecordCategory;
  institute: string;
  post: string;
  fees: string | null;
}

type FilterKey = "all" | DocumentStatus;

const NOT_APPLIED_CATEGORIES = new Set<RecordCategory>([
  "TO_APPLY",
  "NOTIFICATION_TO_COME",
]);

const STATUS_META: Record<
  DocumentStatus,
  { label: string; badgeClass: string; order: number }
> = {
  missing_both: {
    label: "Missing Both",
    badgeClass: "border border-[#fecaca] bg-[#fef2f2] text-[#b91c1c]",
    order: 0,
  },
  missing_form: {
    label: "Missing Form",
    badgeClass: "border border-[#fde68a] bg-[#fffbeb] text-[#b45309]",
    order: 1,
  },
  missing_receipt: {
    label: "Missing Receipt",
    badgeClass: "border border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8]",
    order: 2,
  },
  complete: {
    label: "Complete",
    badgeClass: "border border-[#a7f3d0] bg-[#ecfdf5] text-[#047857]",
    order: 3,
  },
};

const CATEGORY_BADGE_CLASSES: Record<RecordCategory, string> = {
  TO_APPLY: "bg-[#fef9c3] text-[#854d0e]",
  UPCOMING_EXAM: "bg-[#dbeafe] text-[#1e40af]",
  WAITING_FOR_RESULTS: "bg-[#ede9fe] text-[#5b21b6]",
  DECLARED_RESULTS: "bg-[#d1fae5] text-[#065f46]",
  NOTIFICATION_TO_COME: "bg-[#f1f5f9] text-[#334155]",
  REJECTED_POSTS: "bg-[#ffe4e6] text-[#9f1239]",
};

interface DocumentsViewProps {
  records: RecordDTO[];
  onSelectRecord: (record: RecordDTO) => void;
  onNotice?: (tone: "success" | "error", text: string) => void;
}

export function DocumentsView({
  records,
  onSelectRecord,
  onNotice,
}: DocumentsViewProps) {
  const [items, setItems] = useState<DocumentAuditItem[]>([]);
  const [baseDir, setBaseDir] = useState<string>("K:\\Job\\Govt");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [showNotApplied, setShowNotApplied] = useState(false);
  const [folderStates, setFolderStates] = useState<
    Record<string, "opening" | "opened" | "error">
  >({});

  const loadFolders = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/folders", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to scan folders");
      const data = (await res.json()) as {
        baseDir?: string;
        items?: DocumentAuditItem[];
      };
      if (data.baseDir) setBaseDir(data.baseDir);
      setItems(data.items ?? []);
    } catch {
      onNotice?.("error", "Could not scan job folders on disk.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [onNotice]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/folders", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to scan folders");
        return (await res.json()) as {
          baseDir?: string;
          items?: DocumentAuditItem[];
        };
      })
      .then((data) => {
        if (cancelled) return;
        if (data.baseDir) setBaseDir(data.baseDir);
        setItems(data.items ?? []);
      })
      .catch(() => {
        if (!cancelled) {
          onNotice?.("error", "Could not scan job folders on disk.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [onNotice]);

  const recordsById = useMemo(() => {
    const map = new Map<string, RecordDTO>();
    for (const r of records) map.set(r.id, r);
    return map;
  }, [records]);

  const scopedItems = useMemo(() => {
    const list = showNotApplied
      ? items
      : items.filter((item) => !NOT_APPLIED_CATEGORIES.has(item.category));
    return [...list].sort((a, b) => {
      const diff =
        STATUS_META[a.docStatus].order - STATUS_META[b.docStatus].order;
      if (diff !== 0) return diff;
      const instDiff = a.institute.localeCompare(b.institute);
      if (instDiff !== 0) return instDiff;
      return a.post.localeCompare(b.post);
    });
  }, [items, showNotApplied]);

  const counts = useMemo(() => {
    let missing_both = 0;
    let missing_form = 0;
    let missing_receipt = 0;
    let complete = 0;
    for (const item of scopedItems) {
      if (item.docStatus === "missing_both") missing_both++;
      else if (item.docStatus === "missing_form") missing_form++;
      else if (item.docStatus === "missing_receipt") missing_receipt++;
      else complete++;
    }
    return {
      all: scopedItems.length,
      missing_both,
      missing_form,
      missing_receipt,
      complete,
    };
  }, [scopedItems]);

  const hiddenCount = useMemo(
    () =>
      items.filter((item) => NOT_APPLIED_CATEGORIES.has(item.category)).length,
    [items]
  );

  const visibleItems = useMemo(() => {
    if (filter === "all") return scopedItems;
    return scopedItems.filter((item) => item.docStatus === filter);
  }, [scopedItems, filter]);

  async function handleOpenFolder(item: DocumentAuditItem) {
    setFolderStates((prev) => ({ ...prev, [item.id]: "opening" }));
    try {
      const res = await fetch(`/api/records/${item.id}/open-folder`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("Failed to open folder");
      setFolderStates((prev) => ({ ...prev, [item.id]: "opened" }));
      onNotice?.("success", `Opened folder: ${item.folderName}`);
      window.setTimeout(() => {
        setFolderStates((prev) => {
          if (prev[item.id] !== "opened") return prev;
          const next = { ...prev };
          delete next[item.id];
          return next;
        });
      }, 2000);
    } catch {
      setFolderStates((prev) => ({ ...prev, [item.id]: "error" }));
      onNotice?.("error", `Could not open folder: ${item.folderName}`);
      window.setTimeout(() => {
        setFolderStates((prev) => {
          if (prev[item.id] !== "error") return prev;
          const next = { ...prev };
          delete next[item.id];
          return next;
        });
      }, 2000);
    }
  }

  const filterTabs: Array<{ key: FilterKey; label: string; count: number }> = [
    { key: "all", label: "All", count: counts.all },
    { key: "missing_both", label: "Missing Both", count: counts.missing_both },
    { key: "missing_form", label: "Missing Form", count: counts.missing_form },
    {
      key: "missing_receipt",
      label: "Missing Receipt",
      count: counts.missing_receipt,
    },
    { key: "complete", label: "Complete", count: counts.complete },
  ];

  return (
    <section className="flex-1 bg-[#dbeafe] px-5 pb-6 pt-8 sm:px-7 sm:pb-8 sm:pt-10 lg:px-8 lg:pb-8 lg:pt-12">
      {/* Header */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563eb] text-white shadow-2xs">
            <FolderOpen size={16} />
          </span>
          <div>
            <div className="flex items-baseline gap-2.5">
              <h2 className="text-[26px] font-bold leading-tight tracking-[-0.025em] text-[#0F172A]">
                Documents
              </h2>
              <span className="text-lg font-semibold tabular-nums text-[#64748B]">
                {visibleItems.length}
              </span>
            </div>
            <p className="text-xs text-[#475569]">
              Live folder check in <code className="font-mono">{baseDir}</code>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowNotApplied((prev) => !prev)}
            className={`inline-flex h-[38px] items-center gap-2 border px-3.5 text-xs font-semibold transition ${
              showNotApplied
                ? "border-[#0f766e] bg-[#0f766e] text-white hover:bg-[#115e59]"
                : "border-[#cbd5e1] bg-white text-[#1e293b] hover:bg-[#f8fafc]"
            }`}
          >
            {showNotApplied ? <EyeOff size={14} /> : <Eye size={14} />}
            {showNotApplied ? "Hide" : "Show"} To Apply &amp; Expected (
            {hiddenCount})
          </button>

          <button
            type="button"
            disabled={refreshing}
            onClick={() => void loadFolders()}
            title="Rescan folders"
            aria-label="Rescan folders"
            className="flex h-[38px] w-[38px] items-center justify-center border border-[#cbd5e1] bg-white text-[#1e293b] transition hover:bg-[#f8fafc] disabled:opacity-60"
          >
            <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {filterTabs.map((tab) => {
          const active = filter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`inline-flex h-9 items-center gap-1.5 border px-3 text-xs font-semibold transition ${
                active
                  ? "border-[#0f172a] bg-[#0f172a] text-white"
                  : "border-[#cbd5e1] bg-white text-[#334155] hover:bg-[#f8fafc]"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`tabular-nums ${
                  active ? "text-[#cbd5e1]" : "text-[#64748b]"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Content */}
      {loading ? (
        <div className="border border-[#d1fae5] bg-white p-8 text-center text-xs text-[#64748b]">
          Scanning job folders in {baseDir}...
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="border border-dashed border-[#86efac] bg-white p-8 text-center">
          <p className="text-sm font-medium text-[#0f172a]">
            No folders match this filter.
          </p>
          <p className="mt-1 text-xs text-[#64748b]">
            Every tracked job in this view has the required documents in place.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-[#bbf7d0] bg-white">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#bbf7d0] bg-[#dcfce7] text-[11px] font-bold uppercase tracking-wider text-[#14532d]">
                <th className="px-4 py-3">Job &amp; Folder</th>
                <th className="px-3 py-3">Section</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3 text-center">Application Form</th>
                <th className="px-3 py-3 text-center">Payment Receipt</th>
                <th className="px-3 py-3">Extras</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ecfdf5]">
              {visibleItems.map((item) => {
                const statusMeta = STATUS_META[item.docStatus];
                const fullRecord = recordsById.get(item.id);
                return (
                  <tr
                    key={item.id}
                    onClick={() => {
                      if (fullRecord) onSelectRecord(fullRecord);
                    }}
                    className={`transition hover:bg-[#f0fdf4] ${
                      fullRecord ? "cursor-pointer" : ""
                    }`}
                  >
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0f172a]">
                        {item.institute}
                      </p>
                      <p className="text-xs text-[#475569]">{item.post}</p>
                      <p className="mt-0.5 font-mono text-[10px] text-[#64748b]">
                        {item.folderName}
                        {!item.folderExists && " (missing folder)"}
                      </p>
                    </td>

                    <td className="px-3 py-3">
                      <span
                        className={`inline-block whitespace-nowrap px-2 py-0.5 text-[11px] font-semibold ${CATEGORY_BADGE_CLASSES[item.category]}`}
                      >
                        {CATEGORY_LABELS[item.category]}
                      </span>
                    </td>

                    <td className="px-3 py-3">
                      <span
                        className={`inline-block whitespace-nowrap px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.badgeClass}`}
                      >
                        {statusMeta.label}
                      </span>
                    </td>

                    <td className="px-3 py-3 text-center">
                      {item.hasApplicationForm ? (
                        <span
                          title="Application Form.pdf found"
                          className="inline-flex items-center justify-center text-[#059669]"
                        >
                          <CheckCircle2 size={18} />
                        </span>
                      ) : item.isDirectApply ? (
                        <span
                          title="Applied via resume / email — no application form needed"
                          className="inline-block border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 text-[10px] font-semibold text-[#475569]"
                        >
                          Direct (N/A)
                        </span>
                      ) : (
                        <span
                          title="Application Form.pdf missing"
                          className="inline-flex items-center justify-center text-[#dc2626]"
                        >
                          <XCircle size={18} />
                        </span>
                      )}
                    </td>

                    <td className="px-3 py-3 text-center">
                      {item.isFree ? (
                        <span
                          title={`No fee (${item.fees || "Free"}) — receipt not required`}
                          className="inline-block border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 text-[10px] font-semibold text-[#475569]"
                        >
                          Free (N/A)
                        </span>
                      ) : item.hasPaymentReceipt ? (
                        <span
                          title="Payment Receipt.pdf found"
                          className="inline-flex items-center justify-center text-[#059669]"
                        >
                          <CheckCircle2 size={18} />
                        </span>
                      ) : (
                        <span
                          title="Payment Receipt.pdf missing"
                          className="inline-flex items-center justify-center text-[#dc2626]"
                        >
                          <XCircle size={18} />
                        </span>
                      )}
                    </td>

                    <td className="px-3 py-3 text-xs text-[#475569]">
                      <div className="flex flex-col gap-1">
                        {item.othersCount > 0 ? (
                          <span>Others: {item.othersCount}</span>
                        ) : (
                          <span className="text-[#94a3b8]">—</span>
                        )}
                        {item.extraRootFiles.length > 0 && (
                          <span
                            title={`Loose files at root: ${item.extraRootFiles.join(", ")}`}
                            className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#b45309]"
                          >
                            <AlertTriangle size={12} />
                            {item.extraRootFiles.length} unsorted
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3 text-right">
                      {(() => {
                        const state = folderStates[item.id] ?? "idle";
                        return (
                          <button
                            type="button"
                            disabled={state === "opening"}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleOpenFolder(item);
                            }}
                            title={`Open ${item.folderPath}`}
                            aria-label={`Open folder for ${item.institute} ${item.post}`}
                            className={`inline-flex h-8 cursor-pointer items-center gap-1.5 border px-2.5 text-xs font-semibold transition duration-150 active:scale-95 disabled:cursor-wait ${
                              state === "opened"
                                ? "border-[#16a34a] bg-[#16a34a] text-white"
                                : state === "error"
                                ? "border-[#dc2626] bg-[#fef2f2] text-[#dc2626]"
                                : state === "opening"
                                ? "border-[#16a34a] bg-[#bbf7d0] text-[#14532d]"
                                : "border-[#86efac] bg-white text-[#166534] hover:bg-[#dcfce7]"
                            }`}
                          >
                            {state === "opening" ? (
                              <>
                                <Loader2 size={14} className="animate-spin" />
                                Opening...
                              </>
                            ) : state === "opened" ? (
                              <>
                                <Check size={14} />
                                Opened
                              </>
                            ) : state === "error" ? (
                              <>
                                <X size={14} />
                                Failed
                              </>
                            ) : (
                              <>
                                <FolderOpen size={14} />
                                Open
                              </>
                            )}
                          </button>
                        );
                      })()}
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

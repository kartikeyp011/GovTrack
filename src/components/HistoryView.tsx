"use client";

import { useState } from "react";
import { History, RotateCcw } from "lucide-react";
import type { ChangeHistoryDTO, ChangeOperation } from "@/lib/types";

interface HistoryViewProps {
  history: ChangeHistoryDTO[];
  loading: boolean;
  onRevert?: (
    recordId: string,
    historyId: string,
    recordLabel: string
  ) => Promise<void> | void;
}

const OP_STYLES: Record<ChangeOperation, string> = {
  CREATE: "bg-[#b9efdc] text-[#173b2e]",
  UPDATE: "bg-[#c8edf1] text-[#17373b]",
  CATEGORY_CHANGE: "bg-[#d8d1fa] text-[#352a6b]",
  ARCHIVE: "bg-[#f8e2b9] text-[#6b4810]",
  RESTORE: "bg-[#b9efdc] text-[#173b2e]",
  DELETE: "bg-[#f4c7c6] text-[#7a2320]",
};

export function HistoryView({ history, loading, onRevert }: HistoryViewProps) {
  const [revertingId, setRevertingId] = useState<string | null>(null);

  return (
    <section className="flex-1 bg-[#dbeafe] px-5 pb-6 pt-8 sm:px-7 sm:pb-8 sm:pt-10 lg:px-8 lg:pb-8 lg:pt-12">
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563eb] text-white shadow-2xs">
            <History size={16} />
          </span>
          <h2 className="text-[26px] font-bold leading-tight tracking-[-0.025em] text-[#0F172A]">
            Change History
          </h2>
          <span className="text-lg font-semibold tabular-nums text-[#64748B]">
            {history.length}
          </span>
        </div>
      </div>

      {loading ? (
        <div className="mt-6 border border-[#eee8df] bg-[#faf7f1] p-8 text-center text-xs text-[#827b73]">
          Loading change history...
        </div>
      ) : history.length === 0 ? (
        <div className="mt-6 border border-dashed border-[#d7cbbd] bg-[#faf7f1] p-8 text-center">
          <p className="text-sm font-medium text-[#39352f]">
            No recorded changes yet.
          </p>
          <p className="mt-1 text-xs text-[#827b73]">
            Creating, editing, moving, archiving, restoring, or deleting records
            will appear here indefinitely.
          </p>
        </div>
      ) : (
        <div className="mt-4 divide-y divide-[#eee8df] border border-[#e2e8f0] bg-white">
          {history.map((item) => {
            const canRevert =
              Boolean(onRevert) &&
              (((item.operation === "UPDATE" ||
                item.operation === "CATEGORY_CHANGE") &&
                Boolean(item.changesJson)) ||
                item.operation === "ARCHIVE" ||
                item.operation === "RESTORE");

            return (
              <div
                key={item.id}
                className="flex flex-col gap-2 p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-0.5 text-xs font-semibold ${
                        OP_STYLES[item.operation]
                      }`}
                    >
                      {item.operation}
                    </span>
                    <span className="text-sm font-semibold text-[#292725]">
                      {item.recordLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-[#51483f]">{item.summary}</p>
                </div>

                <div className="flex shrink-0 items-center gap-4 text-left sm:text-right">
                  <div className="w-24 shrink-0 sm:flex sm:justify-end">
                    {canRevert && (
                      <button
                        type="button"
                        disabled={revertingId === item.id}
                        onClick={async () => {
                          if (!onRevert) return;
                          setRevertingId(item.id);
                          try {
                            await onRevert(
                              item.recordId,
                              item.id,
                              item.recordLabel
                            );
                          } finally {
                            setRevertingId(null);
                          }
                        }}
                        title="Revert this change"
                        className="inline-flex items-center gap-1.5 border border-[#d7cbbd] bg-[#faf7f1] px-2.5 py-1.5 text-xs font-medium text-[#292725] transition hover:bg-[#f2ece3] disabled:opacity-50"
                      >
                        <RotateCcw size={12} />
                        {revertingId === item.id ? "Reverting..." : "Revert"}
                      </button>
                    )}
                  </div>
                  <div className="sm:w-52">
                    <p className="text-xs text-[#756c61]">
                      {new Date(item.createdAt).toLocaleString()}
                    </p>
                    <p className="font-mono text-[11px] text-[#968b7f]">
                      ID: {item.recordId}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

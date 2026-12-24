"use client";

import { useEffect, useRef, useState } from "react";
import {
  Archive,
  ArrowRightLeft,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  Trash2,
} from "lucide-react";
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  type RecordCategory,
  type RecordDTO,
} from "@/lib/types";

interface RecordRowMenuProps {
  record: RecordDTO;
  onEdit: (record: RecordDTO) => void;
  onMove: (record: RecordDTO, targetCategory: RecordCategory) => void;
  onArchive: (record: RecordDTO) => void;
  onRestore: (record: RecordDTO) => void;
  onRequestDelete: (record: RecordDTO) => void;
}

export function RecordRowMenu({
  record,
  onEdit,
  onMove,
  onArchive,
  onRestore,
  onRequestDelete,
}: RecordRowMenuProps) {
  const [open, setOpen] = useState(false);
  const [showMoveList, setShowMoveList] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
        setShowMoveList(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        setShowMoveList(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const otherCategories = CATEGORY_ORDER.filter(
    (cat) => cat !== record.category
  );

  return (
    <div
      ref={menuRef}
      className="relative inline-block"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        aria-label={`Actions for ${record.institute} ${record.post}`}
        aria-expanded={open}
        onClick={() => {
          setOpen((prev) => !prev);
          setShowMoveList(false);
        }}
        className="flex h-8 w-8 items-center justify-center border border-transparent text-[#665f56] hover:border-[#d7cbbd] hover:bg-[#f2ece3] hover:text-black"
      >
        <MoreHorizontal size={16} />
      </button>

      {open && (
        <div className="absolute right-0 top-9 z-40 w-52 border border-[#d7cbbd] bg-[#fcfaf7] py-1 shadow-lg">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onEdit(record);
            }}
            className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs text-[#292725] hover:bg-[#f2ece3]"
          >
            <Pencil size={14} /> Edit record
          </button>

          {!record.isArchived && (
            <>
              <button
                type="button"
                onClick={() => setShowMoveList((prev) => !prev)}
                className="flex w-full items-center justify-between px-3 py-2 text-left text-xs text-[#292725] hover:bg-[#f2ece3]"
              >
                <span className="flex items-center gap-2.5">
                  <ArrowRightLeft size={14} /> Move category
                </span>
                <span className="text-[10px] text-[#827b73]">
                  {showMoveList ? "−" : "+"}
                </span>
              </button>

              {showMoveList && (
                <div className="border-y border-[#eee8df] bg-[#f7f2ea] py-1">
                  {otherCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        setShowMoveList(false);
                        onMove(record, cat);
                      }}
                      className="block w-full px-6 py-1.5 text-left text-[11px] text-[#39352f] hover:bg-[#eae1d6]"
                    >
                      → {CATEGORY_LABELS[cat]}
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onArchive(record);
                }}
                className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs text-[#292725] hover:bg-[#f2ece3]"
              >
                <Archive size={14} /> Archive
              </button>
            </>
          )}

          {record.isArchived && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onRestore(record);
              }}
              className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs text-[#173b2e] hover:bg-[#e7f7f0]"
            >
              <RotateCcw size={14} /> Restore record
            </button>
          )}

          <div className="my-1 border-t border-[#eee8df]" />

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onRequestDelete(record);
            }}
            className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs text-[#a12823] hover:bg-[#fdeaea]"
          >
            <Trash2 size={14} /> Delete permanently
          </button>
        </div>
      )}
    </div>
  );
}

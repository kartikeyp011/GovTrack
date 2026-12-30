"use client";

import { Check, ExternalLink, KeyRound, Pencil, User } from "lucide-react";
import type { RecordDTO } from "@/lib/types";
import type { QuickCredentialField } from "@/components/QuickCredentialsModal";
import { OpenAiIcon } from "@/components/OpenAiIcon";
import {
  buildExamApplyGuidePrompt,
  openChatGptWithPrompt,
} from "@/lib/gptUpdates";

const AVATAR_PALETTES = [
  "bg-[#dbeafe] text-[#1e40af]",
  "bg-[#fef9c3] text-[#854d0e]",
  "bg-[#ede9fe] text-[#5b21b6]",
  "bg-[#d1fae5] text-[#065f46]",
  "bg-[#ffe4e6] text-[#9f1239]",
  "bg-[#f1f5f9] text-[#334155]",
];

export function getInitials(institute: string): string {
  const words = institute
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "JB";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export function getAvatarTone(institute: string): string {
  let hash = 0;
  for (let i = 0; i < institute.length; i++) {
    hash = (hash * 31 + institute.charCodeAt(i)) | 0;
  }
  return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
}

export function MonogramBadge({
  institute,
  size = "md",
}: {
  institute: string;
  size?: "sm" | "md";
}) {
  const cls =
    size === "sm"
      ? "h-8 w-8 text-[11px] rounded-lg"
      : "h-10 w-10 text-xs rounded-xl";
  return (
    <span
      className={`flex shrink-0 items-center justify-center font-bold tracking-tight ${cls} ${getAvatarTone(
        institute
      )}`}
    >
      {getInitials(institute)}
    </span>
  );
}

export function formatFeeDisplay(fees: string | null): {
  label: string;
  isFree: boolean;
} {
  if (!fees || !fees.trim()) return { label: "—", isFree: false };
  const t = fees.trim();
  if (
    t === "0" ||
    /^free\b/i.test(t) ||
    /^nil$/i.test(t) ||
    /^(₹|rs\.?|inr)\s*0(\.0+)?$/i.test(t)
  ) {
    return { label: "Free", isFree: true };
  }
  return { label: t, isFree: false };
}

export function ActionDock({
  record,
  copiedKey,
  onCopy,
  onEdit,
  onQuickEditCredentials,
  showCredentials = true,
  showGptApply = false,
}: {
  record: RecordDTO;
  copiedKey: string | null;
  onCopy: (key: string, value: string) => void;
  onEdit: (record: RecordDTO) => void;
  onQuickEditCredentials?: (
    record: RecordDTO,
    focusField: QuickCredentialField
  ) => void;
  showCredentials?: boolean;
  showGptApply?: boolean;
}) {
  const uidKey = `${record.id}-uid`;
  const pwKey = `${record.id}-pw`;

  return (
    <div className="flex items-center gap-1">
      {showCredentials &&
        (record.userId ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCopy(uidKey, record.userId!);
            }}
            title={`Copy User ID: ${record.userId}`}
            aria-label="Copy User ID"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#2563eb] transition hover:bg-[#dbeafe]"
          >
            {copiedKey === uidKey ? <Check size={15} /> : <User size={15} />}
          </button>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickEditCredentials?.(record, "userId");
            }}
            title="Add User ID"
            aria-label="Add User ID"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9ca3af] opacity-45 transition hover:bg-[#f1f5f9] hover:opacity-100"
          >
            <User size={15} />
          </button>
        ))}

      {showCredentials &&
        (record.password ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCopy(pwKey, record.password!);
            }}
            title="Copy Password"
            aria-label="Copy Password"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#7c3aed] transition hover:bg-[#ede9fe]"
          >
            {copiedKey === pwKey ? <Check size={15} /> : <KeyRound size={15} />}
          </button>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickEditCredentials?.(record, "password");
            }}
            title="Add Password"
            aria-label="Add Password"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9ca3af] opacity-45 transition hover:bg-[#f1f5f9] hover:opacity-100"
          >
            <KeyRound size={15} />
          </button>
        ))}

      {record.applicationUrl ? (
        <a
          href={record.applicationUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          title="Open Application Portal"
          aria-label="Open Application Portal"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#059669] transition hover:bg-[#d1fae5]"
        >
          <ExternalLink size={15} />
        </a>
      ) : (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onQuickEditCredentials?.(record, "applicationUrl");
          }}
          title="Add Application Link"
          aria-label="Add Application Link"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9ca3af] opacity-45 transition hover:bg-[#f1f5f9] hover:opacity-100"
        >
          <ExternalLink size={15} />
        </button>
      )}

      {showGptApply && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openChatGptWithPrompt(buildExamApplyGuidePrompt(record));
          }}
          title="Ask ChatGPT step-by-step guide to apply"
          aria-label="Ask ChatGPT step-by-step guide to apply"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#111827] transition hover:bg-[#f1f5f9]"
        >
          <OpenAiIcon className="h-4 w-4" />
        </button>
      )}

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onEdit(record);
        }}
        title="Edit record"
        aria-label="Edit record"
        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#475569] transition hover:bg-[#f1f5f9] hover:text-[#0F172A]"
      >
        <Pencil size={15} />
      </button>
    </div>
  );
}

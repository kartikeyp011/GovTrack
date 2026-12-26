"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink, KeyRound, User, X } from "lucide-react";
import type { RecordDTO } from "@/lib/types";

export type QuickCredentialField = "userId" | "password" | "applicationUrl";

export interface QuickCredentialsTarget {
  record: RecordDTO;
  focusField: QuickCredentialField;
}

interface QuickCredentialsModalProps {
  target: QuickCredentialsTarget | null;
  onClose: () => void;
  onSaved: (updated: RecordDTO) => void;
}

export function QuickCredentialsModal({
  target,
  onClose,
  onSaved,
}: QuickCredentialsModalProps) {
  const [userId, setUserId] = useState(target?.record.userId ?? "");
  const [password, setPassword] = useState(target?.record.password ?? "");
  const [applicationUrl, setApplicationUrl] = useState(
    target?.record.applicationUrl ?? ""
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const userIdRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const linkRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!target) return;

    const timer = window.setTimeout(() => {
      if (target.focusField === "userId") userIdRef.current?.focus();
      else if (target.focusField === "password") passwordRef.current?.focus();
      else linkRef.current?.focus();
    }, 30);

    return () => window.clearTimeout(timer);
  }, [target]);

  useEffect(() => {
    if (!target) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [target, onClose]);

  if (!target) return null;
  const { record } = target;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSaving(true);
    try {
      const res = await fetch(`/api/records/${record.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          password,
          applicationUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to update details.");
        return;
      }
      onSaved(data.record as RecordDTO);
      onClose();
    } catch {
      setErrorMsg("Network error while saving details.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-creds-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#e5ddd2] bg-[#fcfaf7] text-[#111827] shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#e9dfd2] bg-[#f7f2ea] px-5 py-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6b7280]">
              Quick Credentials &amp; Link
            </p>
            <h2
              id="quick-creds-title"
              className="mt-0.5 truncate text-base font-bold text-[#111827]"
            >
              {record.institute} — {record.post}
            </h2>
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

        <form onSubmit={handleSave} className="space-y-3.5 p-5">
          {errorMsg && (
            <div className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-xs text-[#b91c1c]">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[#374151]">
              <User size={13} className="text-[#0d9488]" />
              User ID
            </label>
            <input
              ref={userIdRef}
              type="text"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder="Application portal User ID / Reg No."
              className="w-full rounded-xl border border-[#d7cbbd] bg-white px-3 py-2 text-xs text-[#111827] outline-none focus:border-[#111827]"
            />
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[#374151]">
              <KeyRound size={13} className="text-[#7c3aed]" />
              Password
            </label>
            <input
              ref={passwordRef}
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Application portal Password"
              className="w-full rounded-xl border border-[#d7cbbd] bg-white px-3 py-2 text-xs text-[#111827] outline-none focus:border-[#111827]"
            />
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[#374151]">
              <ExternalLink size={13} className="text-[#2563eb]" />
              Application Link (URL)
            </label>
            <input
              ref={linkRef}
              type="url"
              value={applicationUrl}
              onChange={(e) => setApplicationUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-xl border border-[#d7cbbd] bg-white px-3 py-2 text-xs text-[#111827] outline-none focus:border-[#111827]"
            />
          </div>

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
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

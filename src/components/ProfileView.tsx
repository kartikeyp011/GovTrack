"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Save, UserCircle2 } from "lucide-react";

type ProfileFields = {
  fullName: string;
  fatherName: string;
  motherName: string;
  dateOfBirth: string;
  gender: string;
  category: string;
  nationality: string;
  maritalStatus: string;
  email: string;
  phone: string;
  alternatePhone: string;
  aadharNumber: string;
  panNumber: string;
  passportNumber: string;
  drivingLicenseNumber: string;
  permanentAddress: string;
  correspondenceAddress: string;
  district: string;
  state: string;
  pincode: string;
  class10Board: string;
  class10School: string;
  class10Year: string;
  class10Percentage: string;
  class10RollNumber: string;
  class12Board: string;
  class12School: string;
  class12Year: string;
  class12Percentage: string;
  class12RollNumber: string;
  gradDegree: string;
  gradBranch: string;
  gradUniversity: string;
  gradYear: string;
  gradPercentage: string;
  postGradDetails: string;
  skills: string;
  experience: string;
  bankAccountHolder: string;
  bankName: string;
  bankAccountNumber: string;
  bankIfsc: string;
  notes: string;
};

type FieldKey = keyof ProfileFields;

const EMPTY_PROFILE: ProfileFields = {
  fullName: "",
  fatherName: "",
  motherName: "",
  dateOfBirth: "",
  gender: "",
  category: "",
  nationality: "",
  maritalStatus: "",
  email: "",
  phone: "",
  alternatePhone: "",
  aadharNumber: "",
  panNumber: "",
  passportNumber: "",
  drivingLicenseNumber: "",
  permanentAddress: "",
  correspondenceAddress: "",
  district: "",
  state: "",
  pincode: "",
  class10Board: "",
  class10School: "",
  class10Year: "",
  class10Percentage: "",
  class10RollNumber: "",
  class12Board: "",
  class12School: "",
  class12Year: "",
  class12Percentage: "",
  class12RollNumber: "",
  gradDegree: "",
  gradBranch: "",
  gradUniversity: "",
  gradYear: "",
  gradPercentage: "",
  postGradDetails: "",
  skills: "",
  experience: "",
  bankAccountHolder: "",
  bankName: "",
  bankAccountNumber: "",
  bankIfsc: "",
  notes: "",
};

interface FieldDef {
  key: FieldKey;
  label: string;
  placeholder?: string;
  multiline?: boolean;
  fullWidth?: boolean;
}

const SECTIONS: Array<{ title: string; fields: FieldDef[] }> = [
  {
    title: "Personal & Identity Details",
    fields: [
      { key: "fullName", label: "Full Name", placeholder: "As per 10th marksheet" },
      { key: "fatherName", label: "Father's Name" },
      { key: "motherName", label: "Mother's Name" },
      { key: "dateOfBirth", label: "Date of Birth", placeholder: "DD/MM/YYYY" },
      { key: "gender", label: "Gender", placeholder: "Male / Female / Other" },
      { key: "category", label: "Category", placeholder: "General / OBC / EWS / SC / ST" },
      { key: "nationality", label: "Nationality", placeholder: "Indian" },
      { key: "maritalStatus", label: "Marital Status", placeholder: "Unmarried / Married" },
      { key: "email", label: "Email ID" },
      { key: "phone", label: "Mobile Number" },
      { key: "alternatePhone", label: "Alternate Phone" },
      { key: "aadharNumber", label: "Aadhar Number" },
      { key: "panNumber", label: "PAN Number" },
      { key: "passportNumber", label: "Passport Number" },
      { key: "drivingLicenseNumber", label: "Driving License Number" },
    ],
  },
  {
    title: "Address Details",
    fields: [
      { key: "permanentAddress", label: "Permanent Address", multiline: true, fullWidth: true },
      { key: "correspondenceAddress", label: "Correspondence Address", multiline: true, fullWidth: true },
      { key: "district", label: "District" },
      { key: "state", label: "State" },
      { key: "pincode", label: "PIN Code" },
    ],
  },
  {
    title: "Class 10th (Matriculation)",
    fields: [
      { key: "class10Board", label: "10th Board", placeholder: "e.g. CBSE / ICSE / State Board" },
      { key: "class10School", label: "10th School Name" },
      { key: "class10Year", label: "10th Passing Year", placeholder: "e.g. 2018" },
      { key: "class10Percentage", label: "10th Percentage / CGPA" },
      { key: "class10RollNumber", label: "10th Roll Number" },
    ],
  },
  {
    title: "Class 12th (Intermediate)",
    fields: [
      { key: "class12Board", label: "12th Board", placeholder: "e.g. CBSE / ISC / State Board" },
      { key: "class12School", label: "12th School Name" },
      { key: "class12Year", label: "12th Passing Year", placeholder: "e.g. 2020" },
      { key: "class12Percentage", label: "12th Percentage / CGPA" },
      { key: "class12RollNumber", label: "12th Roll Number" },
    ],
  },
  {
    title: "Graduation & Post-Graduation",
    fields: [
      { key: "gradDegree", label: "Degree", placeholder: "e.g. B.Tech / B.Sc / B.A" },
      { key: "gradBranch", label: "Branch / Stream", placeholder: "e.g. Computer Science" },
      { key: "gradUniversity", label: "University / College" },
      { key: "gradYear", label: "Graduation Year", placeholder: "e.g. 2024" },
      { key: "gradPercentage", label: "Percentage / CGPA" },
      { key: "postGradDetails", label: "Post-Graduation / Diploma (if any)", multiline: true, fullWidth: true },
    ],
  },
  {
    title: "Bank & Additional Details",
    fields: [
      { key: "bankAccountHolder", label: "Account Holder Name" },
      { key: "bankName", label: "Bank Name" },
      { key: "bankAccountNumber", label: "Account Number" },
      { key: "bankIfsc", label: "IFSC Code" },
      { key: "skills", label: "Skills / Typing Speed / Certifications", multiline: true, fullWidth: true },
      { key: "experience", label: "Work Experience (if any)", multiline: true, fullWidth: true },
      { key: "notes", label: "Other Notes", multiline: true, fullWidth: true },
    ],
  },
];

interface ProfileViewProps {
  onSavedNotice?: (msg: string) => void;
}

export function ProfileView({ onSavedNotice }: ProfileViewProps) {
  const [form, setForm] = useState<ProfileFields>(EMPTY_PROFILE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copiedKey, setCopiedKey] = useState<FieldKey | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/profile")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.profile) return;
        const p = data.profile as Record<string, unknown>;
        const next: ProfileFields = { ...EMPTY_PROFILE };
        for (const k of Object.keys(EMPTY_PROFILE) as FieldKey[]) {
          next[k] = typeof p[k] === "string" ? (p[k] as string) : "";
        }
        setForm(next);
      })
      .catch(() => {
        if (active) setErrorMsg("Failed to load profile.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleCopy(key: FieldKey) {
    const val = form[key].trim();
    if (!val) return;
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1500);
    } catch {
      // Clipboard API unavailable
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to save profile.");
        return;
      }
      onSavedNotice?.("Profile details saved to SQLite.");
    } catch {
      setErrorMsg("Network error while saving profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="flex-1 bg-[#dbeafe] px-5 pb-6 pt-8 sm:px-7 sm:pb-8 sm:pt-10 lg:px-8 lg:pb-8 lg:pt-12">
      <form onSubmit={handleSave}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563eb] text-white shadow-2xs">
              <UserCircle2 size={17} />
            </span>
            <div>
              <h2 className="text-[26px] font-bold leading-tight tracking-[-0.025em] text-[#0F172A]">
                My Profile
              </h2>
              <p className="text-xs text-[#4b5563]">
                Store your government form details once and copy any field in one click.
              </p>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving || loading}
            className="inline-flex h-[38px] items-center gap-2 rounded-lg bg-[#0F172A] px-4 text-xs font-semibold text-white shadow-[0_2px_6px_rgba(15,23,42,0.15)] transition hover:-translate-y-0.5 hover:bg-[#1E293B] disabled:opacity-60"
          >
            <Save size={15} />
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </div>

        {errorMsg && (
          <div className="mt-4 border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-xs text-[#b91c1c]">
            {errorMsg}
          </div>
        )}

        {loading ? (
          <div className="mt-6 border border-[#f5d0fe] bg-white/80 p-8 text-center text-xs text-[#6b7280]">
            Loading profile...
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {SECTIONS.map((sec) => (
              <div
                key={sec.title}
                className="border border-[#e9d5ff] bg-white/90 p-4 sm:p-5"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#6b21a8]">
                    {sec.title}
                  </h3>
                  {sec.title === "Address Details" && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          correspondenceAddress: prev.permanentAddress,
                        }))
                      }
                      className="border border-[#e9d5ff] bg-[#faf5ff] px-2.5 py-1 text-[11px] font-medium text-[#6b21a8] hover:bg-[#f3e8ff]"
                    >
                      Copy Permanent to Correspondence
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                  {sec.fields.map((f) => {
                    const hasVal = form[f.key].trim().length > 0;
                    const isCopied = copiedKey === f.key;
                    return (
                      <div
                        key={f.key}
                        className={
                          f.fullWidth ? "sm:col-span-2 lg:col-span-3" : ""
                        }
                      >
                        <label className="mb-1 block text-[11px] font-semibold text-[#4b5563]">
                          {f.label}
                        </label>
                        <div className="flex items-stretch gap-1.5">
                          {f.multiline ? (
                            <textarea
                              rows={2}
                              value={form[f.key]}
                              onChange={(e) =>
                                setForm((prev) => ({
                                  ...prev,
                                  [f.key]: e.target.value,
                                }))
                              }
                              placeholder={f.placeholder ?? ""}
                              className="min-w-0 flex-1 border border-[#d7cbbd] bg-white px-3 py-2 text-xs text-[#111827] outline-none focus:border-[#7e22ce]"
                            />
                          ) : (
                            <input
                              type="text"
                              value={form[f.key]}
                              onChange={(e) =>
                                setForm((prev) => ({
                                  ...prev,
                                  [f.key]: e.target.value,
                                }))
                              }
                              placeholder={f.placeholder ?? ""}
                              className="min-w-0 flex-1 border border-[#d7cbbd] bg-white px-3 py-2 text-xs text-[#111827] outline-none focus:border-[#7e22ce]"
                            />
                          )}
                          <button
                            type="button"
                            disabled={!hasVal}
                            onClick={() => void handleCopy(f.key)}
                            title={
                              hasVal
                                ? `Copy ${f.label}`
                                : `No ${f.label} to copy`
                            }
                            aria-label={`Copy ${f.label}`}
                            className={`flex w-9 shrink-0 items-center justify-center border transition ${
                              isCopied
                                ? "border-[#16a34a] bg-[#22c55e] text-white"
                                : hasVal
                                ? "border-[#d8b4fe] bg-[#faf5ff] text-[#6b21a8] hover:bg-[#f3e8ff]"
                                : "cursor-not-allowed border-[#e5e7eb] bg-[#f3f4f6] text-[#9ca3af] opacity-50"
                            }`}
                          >
                            {isCopied ? (
                              <Check size={14} />
                            ) : (
                              <Copy size={14} />
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </form>
    </section>
  );
}

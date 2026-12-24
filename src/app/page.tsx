"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  Bell,
  CalendarDays,
  Clock3,
  CheckCircle2,
  Archive,
  Search,
  Plus,
  Download,
  ArrowUpRight,
  BriefcaseBusiness,
  GraduationCap,
  Settings,
  Sun,
  Moon,
  FileClock,
  Building2,
  History,
  X,
  Ban,
  Menu,
  RefreshCw,
  HardDriveDownload,
  RotateCcw,
  AlertCircle,
  Clock,
  Check,
} from "lucide-react";
import {
  CATEGORY_LABELS,
  formatDisplayDate,
  getDeadlineUrgency,
  isPastExactDate,
  isWithinDayWindow,
  type ChangeHistoryDTO,
  type RecordCategory,
  type RecordDTO,
} from "@/lib/types";
import { CategoryView } from "@/components/CategoryView";
import { HistoryView } from "@/components/HistoryView";
import { RecordFormModal } from "@/components/RecordFormModal";
import { RecordDetailModal } from "@/components/RecordDetailModal";
import { ConfirmDialog } from "@/components/ConfirmDialog";

type NavKey =
  | "DASHBOARD"
  | RecordCategory
  | "ARCHIVE"
  | "HISTORY"
  | "SETTINGS";

const navigation: Array<{
  key: NavKey;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { key: "DASHBOARD", label: "Dashboard", icon: LayoutDashboard },
  { key: "TO_APPLY", label: "To Apply", icon: BriefcaseBusiness },
  { key: "UPCOMING_EXAM", label: "Upcoming Exam", icon: CalendarDays },
  { key: "WAITING_FOR_RESULTS", label: "Waiting for Results", icon: Clock3 },
  { key: "DECLARED_RESULTS", label: "Declared Results", icon: CheckCircle2 },
  { key: "NOTIFICATION_TO_COME", label: "Notification To Come", icon: Bell },
  { key: "REJECTED_POSTS", label: "Rejected Posts", icon: Ban },
  { key: "ARCHIVE", label: "Archive", icon: Archive },
  { key: "HISTORY", label: "Change History", icon: History },
];

const tones: Record<string, string> = {
  pink: "bg-[#f4c7c6]",
  yellow: "bg-[#f8e2b9]",
  purple: "bg-[#d8d1fa]",
  blue: "bg-[#c8edf1]",
  mint: "bg-[#b9efdc]",
};

function SectionTitle({
  title,
  subtitle,
  actionLabel,
  onAction,
}: {
  title: string;
  subtitle: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="mb-5 flex items-center justify-between gap-3">
      <div>
        <h2 className="text-[17px] font-semibold tracking-tight text-[#292725]">
          {title}
        </h2>
        <p className="mt-1 text-xs text-[#827b73]">{subtitle}</p>
      </div>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="shrink-0 text-xs font-medium text-[#777067] transition hover:text-black"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export default function Home() {
  const [active, setActive] = useState<NavKey>("DASHBOARD");
  const [query, setQuery] = useState("");
  const [dark, setDark] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [activeRecords, setActiveRecords] = useState<RecordDTO[]>([]);
  const [archivedRecords, setArchivedRecords] = useState<RecordDTO[]>([]);
  const [historyItems, setHistoryItems] = useState<ChangeHistoryDTO[]>([]);
  const [payLevels, setPayLevels] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{
    tone: "success" | "error" | "info";
    text: string;
  } | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [formCategory, setFormCategory] =
    useState<RecordCategory>("TO_APPLY");
  const [editingRecord, setEditingRecord] = useState<RecordDTO | null>(null);
  const [detailRecord, setDetailRecord] = useState<RecordDTO | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RecordDTO | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [excelStatus, setExcelStatus] = useState<{
    pending: boolean;
    lastSyncedAt: string | null;
    lastError: string | null;
  }>({ pending: false, lastSyncedAt: null, lastError: null });
  const [syncingExcel, setSyncingExcel] = useState(false);
  const [backupStatus, setBackupStatus] = useState<{
    latestFridayPeriod: string;
    lastBackupPeriod: string | null;
    lastBackupAt: string | null;
    lastBackupError: string | null;
    backups: Array<{
      filename: string;
      kind: "weekly" | "manual";
      period: string;
      createdAt: string;
      sizeBytes: number;
      recordCount: number;
      integrityCheck: string;
    }>;
  } | null>(null);
  const [creatingBackup, setCreatingBackup] = useState(false);
  const [restoreTarget, setRestoreTarget] = useState<string | null>(null);
  const [restoringBackup, setRestoringBackup] = useState(false);
  const [importingSeed, setImportingSeed] = useState(false);

  const fetchAllData = useCallback(async () => {
    try {
      const [activeRes, archRes, histRes, payRes, excelRes, backupRes] =
        await Promise.all([
          fetch("/api/records?archived=false"),
          fetch("/api/records?archived=true"),
          fetch("/api/history?limit=150"),
          fetch("/api/suggestions/pay-levels"),
          fetch("/api/excel/sync"),
          fetch("/api/backup"),
        ]);

      if (!activeRes.ok || !archRes.ok || !histRes.ok || !payRes.ok) {
        throw new Error("Failed to load data from SQLite");
      }

      const [activeData, archData, histData, payData, excelData, backupData] =
        await Promise.all([
          activeRes.json(),
          archRes.json(),
          histRes.json(),
          payRes.json(),
          excelRes.ok ? excelRes.json() : Promise.resolve(null),
          backupRes.ok ? backupRes.json() : Promise.resolve(null),
        ]);

      setActiveRecords((activeData.records as RecordDTO[]) ?? []);
      setArchivedRecords((archData.records as RecordDTO[]) ?? []);
      setHistoryItems((histData.history as ChangeHistoryDTO[]) ?? []);
      setPayLevels((payData.suggestions as string[]) ?? []);
      if (excelData) {
        setExcelStatus({
          pending: Boolean(excelData.pending),
          lastSyncedAt: excelData.lastSyncedAt ?? null,
          lastError: excelData.lastError ?? null,
        });
      }
      if (backupData) {
        setBackupStatus(backupData);
      }
    } catch {
      setBanner({
        tone: "error",
        text: "Failed to load records from the local database.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  const loadAllData = useCallback(async () => {
    setLoading(true);
    await fetchAllData();
  }, [fetchAllData]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/records?archived=false"),
      fetch("/api/records?archived=true"),
      fetch("/api/history?limit=150"),
      fetch("/api/suggestions/pay-levels"),
      fetch("/api/excel/sync"),
      fetch("/api/backup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "check" }),
      }),
    ])
      .then(async ([activeRes, archRes, histRes, payRes, excelRes, backupRes]) => {
        if (!activeRes.ok || !archRes.ok || !histRes.ok || !payRes.ok) {
          throw new Error("Failed to load data from SQLite");
        }
        const [activeData, archData, histData, payData, excelData, backupData] =
          await Promise.all([
            activeRes.json(),
            archRes.json(),
            histRes.json(),
            payRes.json(),
            excelRes.ok ? excelRes.json() : Promise.resolve(null),
            backupRes.ok ? backupRes.json() : Promise.resolve(null),
          ]);
        if (!active) return;
        setActiveRecords((activeData.records as RecordDTO[]) ?? []);
        setArchivedRecords((archData.records as RecordDTO[]) ?? []);
        setHistoryItems((histData.history as ChangeHistoryDTO[]) ?? []);
        setPayLevels((payData.suggestions as string[]) ?? []);
        if (excelData) {
          setExcelStatus({
            pending: Boolean(excelData.pending),
            lastSyncedAt: excelData.lastSyncedAt ?? null,
            lastError: excelData.lastError ?? null,
          });
        }
        if (backupData?.status) {
          setBackupStatus(backupData.status);
          if (backupData.error) {
            setBanner({
              tone: "error",
              text: `Scheduled weekly backup failed: ${backupData.error}`,
            });
          } else if (backupData.ran) {
            setBanner({
              tone: "info",
              text: `Weekly Friday backup created for period ${backupData.period}.`,
            });
          }
        }
      })
      .catch(() => {
        if (active) {
          setBanner({
            tone: "error",
            text: "Failed to load records from the local database.",
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function openAddModal(category: RecordCategory = "TO_APPLY") {
    setEditingRecord(null);
    setFormCategory(category);
    setFormOpen(true);
  }

  function openEditModal(record: RecordDTO) {
    setEditingRecord(record);
    setFormCategory(record.category);
    setFormOpen(true);
  }

  async function handleMoveRecord(
    record: RecordDTO,
    targetCategory: RecordCategory
  ) {
    try {
      const res = await fetch(`/api/records/${record.id}/move`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category: targetCategory }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ tone: "error", text: data.error ?? "Failed to move record." });
        return;
      }
      if (detailRecord?.id === record.id) {
        setDetailRecord(data.record as RecordDTO);
      }
      setBanner({
        tone: "success",
        text: `Moved "${record.institute} — ${record.post}" to ${CATEGORY_LABELS[targetCategory]}.`,
      });
      await loadAllData();
    } catch {
      setBanner({ tone: "error", text: "Network error while moving record." });
    }
  }

  async function handleArchiveRecord(record: RecordDTO) {
    try {
      const res = await fetch(`/api/records/${record.id}/archive`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({
          tone: "error",
          text: data.error ?? "Failed to archive record.",
        });
        return;
      }
      if (detailRecord?.id === record.id) setDetailRecord(null);
      setBanner({
        tone: "success",
        text: `Archived "${record.institute} — ${record.post}".`,
      });
      await loadAllData();
    } catch {
      setBanner({ tone: "error", text: "Network error while archiving record." });
    }
  }

  async function handleRestoreRecord(record: RecordDTO) {
    try {
      const res = await fetch(`/api/records/${record.id}/restore`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({
          tone: "error",
          text: data.error ?? "Failed to restore record.",
        });
        return;
      }
      if (detailRecord?.id === record.id) setDetailRecord(null);
      setBanner({
        tone: "success",
        text: `Restored "${record.institute} — ${record.post}".`,
      });
      await loadAllData();
    } catch {
      setBanner({ tone: "error", text: "Network error while restoring record." });
    }
  }

  async function handleRetryExcelSync() {
    setSyncingExcel(true);
    try {
      const res = await fetch("/api/excel/sync", { method: "POST" });
      const data = await res.json();
      setExcelStatus({
        pending: Boolean(data.pending),
        lastSyncedAt: data.syncedAt ?? null,
        lastError: data.error ?? null,
      });
      if (data.synced) {
        setBanner({
          tone: "success",
          text: "Recruitment_Tracker.xlsx synchronized successfully.",
        });
      } else {
        setBanner({
          tone: "error",
          text: data.error ?? "Excel sync is still pending.",
        });
      }
    } catch {
      setBanner({
        tone: "error",
        text: "Network error while retrying Excel sync.",
      });
    } finally {
      setSyncingExcel(false);
    }
  }

  async function handleCreateManualBackup() {
    setCreatingBackup(true);
    try {
      const res = await fetch("/api/backup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({
          tone: "error",
          text: data.error ?? "Failed to create backup.",
        });
        return;
      }
      if (data.status) setBackupStatus(data.status);
      setBanner({
        tone: "success",
        text: `Backup created: ${data.backup?.filename ?? "completed"}.`,
      });
    } catch {
      setBanner({ tone: "error", text: "Network error while creating backup." });
    } finally {
      setCreatingBackup(false);
    }
  }

  async function handleConfirmRestoreBackup() {
    if (!restoreTarget) return;
    setRestoringBackup(true);
    try {
      const res = await fetch("/api/backup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "restore", filename: restoreTarget }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({
          tone: "error",
          text: data.error ?? "Failed to restore backup.",
        });
        return;
      }
      setRestoreTarget(null);
      setBanner({
        tone: "success",
        text: `Database restored from ${data.restoredFrom}.`,
      });
      await loadAllData();
    } catch {
      setBanner({
        tone: "error",
        text: "Network error while restoring backup.",
      });
    } finally {
      setRestoringBackup(false);
    }
  }

  async function handleImportSeedData() {
    setImportingSeed(true);
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setBanner({
          tone: "error",
          text: data.error ?? "Failed to import initial records.",
        });
        return;
      }
      setBanner({
        tone: "success",
        text: `Initial data import complete: ${data.inserted} added, ${data.skipped} skipped (already present).`,
      });
      await loadAllData();
    } catch {
      setBanner({
        tone: "error",
        text: "Network error while importing initial records.",
      });
    } finally {
      setImportingSeed(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/records/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({
          tone: "error",
          text: data.error ?? "Failed to delete record.",
        });
        return;
      }
      if (detailRecord?.id === deleteTarget.id) setDetailRecord(null);
      setBanner({
        tone: "success",
        text: `Permanently deleted "${deleteTarget.institute} — ${deleteTarget.post}".`,
      });
      setDeleteTarget(null);
      await loadAllData();
    } catch {
      setBanner({ tone: "error", text: "Network error while deleting record." });
    } finally {
      setDeleting(false);
    }
  }

  const counts = useMemo(() => {
    const byCategory: Record<RecordCategory, number> = {
      NOTIFICATION_TO_COME: 0,
      REJECTED_POSTS: 0,
      TO_APPLY: 0,
      UPCOMING_EXAM: 0,
      WAITING_FOR_RESULTS: 0,
      DECLARED_RESULTS: 0,
    };
    let closingSoon = 0;

    for (const r of activeRecords) {
      byCategory[r.category] += 1;
      if (r.category === "TO_APPLY" && r.closingDateExact) {
        const { urgency } = getDeadlineUrgency(r.closingDateExact);
        if (urgency === "red" || urgency === "amber") closingSoon += 1;
      }
    }
    return {
      totalActive: activeRecords.length,
      byCategory,
      closingSoon,
    };
  }, [activeRecords]);

  const toApplyList = useMemo(() => {
    return activeRecords
      .filter((r) => {
        if (r.category !== "TO_APPLY" || !r.closingDateExact) return false;
        const { urgency } = getDeadlineUrgency(r.closingDateExact);
        return urgency === "red" || urgency === "amber";
      })
      .sort((a, b) =>
        (a.closingDateExact ?? "").localeCompare(b.closingDateExact ?? "")
      )
      .slice(0, 6);
  }, [activeRecords]);

  const upcomingExams = useMemo(() => {
    return activeRecords
      .filter(
        (r) =>
          r.category === "UPCOMING_EXAM" &&
          isWithinDayWindow(r.examDateExact, -7, 7)
      )
      .sort((a, b) =>
        (a.examDateExact ?? "").localeCompare(b.examDateExact ?? "")
      )
      .slice(0, 5);
  }, [activeRecords]);

  const globalSearchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return [...activeRecords, ...archivedRecords]
      .filter((r) =>
        [
          r.institute,
          r.post,
          r.notificationNumber,
          r.payLevel,
          r.notes,
          r.result,
          r.rejectionReason,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 8);
  }, [activeRecords, archivedRecords, query]);

  const defaultAddCategory: RecordCategory =
    active !== "DASHBOARD" &&
    active !== "ARCHIVE" &&
    active !== "HISTORY" &&
    active !== "SETTINGS"
      ? active
      : "TO_APPLY";

  const isDashboard = active === "DASHBOARD";

  return (
    <main
      className={`relative ${
        isDashboard ? "min-h-screen lg:h-screen lg:overflow-hidden" : "min-h-screen"
      } overflow-x-hidden ${
        dark ? "bg-[#242321]" : "bg-[#f1c5c2]"
      } p-0 transition-colors`}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-[-12px] overflow-hidden text-center text-[clamp(90px,18vw,240px)] font-black leading-none tracking-[-0.09em] ${
          dark ? "text-white/[0.035]" : "text-white/30"
        }`}
      >
        GovTrack
      </div>

      <div
        className={`relative mx-auto flex ${
          isDashboard ? "min-h-screen lg:h-full" : "min-h-screen"
        } w-full max-w-none overflow-hidden border-0 ${
          dark
            ? "border-[#48443f] bg-[#302e2b] text-[#f3eee8]"
            : "border-white/70 bg-[#fcfaf7] text-[#292725]"
        }`}
      >
        <aside className="hidden w-[78px] shrink-0 flex-col items-center border-r border-black/[0.045] py-7 sm:flex lg:w-[92px]">
          <button
            type="button"
            title="GovTrack Dashboard"
            onClick={() => setActive("DASHBOARD")}
            className="flex h-12 w-12 items-center justify-center bg-[#b9efdc] text-lg font-black tracking-tight text-[#152e26]"
          >
            K
          </button>

          <div className="mt-8 flex flex-col items-center gap-1.5">
            {navigation.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                title={label}
                aria-label={label}
                onClick={() => setActive(key)}
                className={`group relative flex h-11 w-11 items-center justify-center transition ${
                  active === key
                    ? "bg-[#242321] text-white shadow-md"
                    : "text-[#81796f] hover:bg-[#f0e9df] hover:text-[#292725]"
                }`}
              >
                <Icon size={18} strokeWidth={1.8} />
                {active === key && (
                  <span className="absolute -left-[17px] h-5 w-[3px] bg-[#a9e9d3]" />
                )}
                <span className="pointer-events-none absolute left-[54px] z-30 hidden whitespace-nowrap bg-[#242321] px-3 py-2 text-xs text-white shadow-lg group-hover:block">
                  {label}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-auto flex flex-col items-center gap-2">
            <button
              type="button"
              title="Toggle light/dark appearance"
              onClick={() => setDark(!dark)}
              className={`flex h-11 w-11 items-center justify-center transition ${
                dark
                  ? "bg-[#242321] text-white"
                  : "bg-[#f0e9df] text-[#655d53] hover:bg-[#e9dfd3]"
              }`}
            >
              {dark ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <button
              type="button"
              title="Settings"
              onClick={() => setActive("SETTINGS")}
              className={`flex h-11 w-11 items-center justify-center transition ${
                active === "SETTINGS"
                  ? "bg-[#242321] text-white"
                  : "text-[#81796f] hover:bg-[#f0e9df]"
              }`}
            >
              <Settings size={18} />
            </button>
          </div>
        </aside>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <header className="shrink-0 px-5 pb-6 pt-6 sm:px-8 sm:pb-7 sm:pt-7 lg:px-10">
            <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-center">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Open navigation menu"
                  aria-expanded={mobileMenuOpen}
                  onClick={() => setMobileMenuOpen((prev) => !prev)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center bg-[#f2ece3] text-[#292725] sm:hidden"
                >
                  {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
                </button>
                <div className="hidden h-11 w-11 shrink-0 items-center justify-center bg-[#b9efdc] text-[#152e26] sm:hidden">
                  <BriefcaseBusiness size={21} />
                </div>
                <div>
                  <h1 className="text-[23px] font-medium tracking-[-0.045em] sm:text-[30px]">
                    Welcome back, <span className="font-bold">Kartikey!</span>
                  </h1>
                  {active === "DASHBOARD" ? (
                    <p className="mt-1 text-xs text-[#827b73] sm:text-sm">
                      Your recruitment journey, all in one place.
                    </p>
                  ) : (
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[#827b73] sm:text-sm">
                      <button
                        type="button"
                        onClick={() => setActive("DASHBOARD")}
                        className="hover:text-[#292725] hover:underline"
                      >
                        Dashboard
                      </button>
                      <span>/</span>
                      <span className="font-medium text-[#292725]">
                        {navigation.find((n) => n.key === active)?.label ??
                          "Settings"}
                      </span>
                    </p>
                  )}
                </div>
              </div>

              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <div className="relative min-w-0 flex-1 sm:min-w-[240px] xl:w-[320px] xl:flex-none">
                  <label className="flex h-11 w-full items-center gap-2 border border-black/[0.04] bg-[#f2ece3] px-3.5">
                    <Search size={18} className="shrink-0 text-[#665f56]" />
                    <input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") setQuery("");
                      }}
                      placeholder="Search all records..."
                      className="min-w-0 flex-1 bg-transparent text-sm text-[#292725] outline-none placeholder:text-[#81796f]"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => setQuery("")}
                        aria-label="Clear search"
                      >
                        <X size={15} className="text-[#81796f]" />
                      </button>
                    )}
                  </label>

                  {query.trim().length > 0 && (
                    <div className="absolute left-0 right-0 top-12 z-40 max-h-80 overflow-y-auto border border-[#d7cbbd] bg-[#fcfaf7] shadow-xl">
                      {globalSearchResults.length === 0 ? (
                        <p className="p-3 text-xs text-[#756c61]">
                          No matching records across any category.
                        </p>
                      ) : (
                        <ul className="divide-y divide-[#eee8df]">
                          {globalSearchResults.map((rec) => (
                            <li key={rec.id}>
                              <button
                                type="button"
                                onClick={() => {
                                  setDetailRecord(rec);
                                  setQuery("");
                                }}
                                className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition hover:bg-[#f2ece3]"
                              >
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-[#292725]">
                                    {rec.institute} — {rec.post}
                                  </p>
                                  {rec.notificationNumber && (
                                    <p className="truncate text-xs text-[#756c61]">
                                      {rec.notificationNumber}
                                    </p>
                                  )}
                                </div>
                                <span className="shrink-0 bg-[#f2ece3] px-2 py-0.5 text-xs font-medium text-[#51483f]">
                                  {rec.isArchived
                                    ? "Archived"
                                    : CATEGORY_LABELS[rec.category]}
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => openAddModal(defaultAddCategory)}
                  className="flex h-11 shrink-0 items-center gap-2 bg-[#242321] px-4 text-xs font-medium text-white transition hover:bg-black"
                >
                  <Plus size={16} /> Add Record
                </button>
                <button
                  type="button"
                  onClick={() => void handleRetryExcelSync()}
                  disabled={syncingExcel}
                  title={
                    excelStatus.lastSyncedAt
                      ? `Last synced: ${new Date(
                          excelStatus.lastSyncedAt
                        ).toLocaleString()}`
                      : "Sync Recruitment_Tracker.xlsx"
                  }
                  className="flex h-11 shrink-0 items-center gap-2 border border-[#d7cbbd] bg-[#f2ece3] px-3.5 text-xs font-medium text-[#39352f] transition hover:bg-[#eae1d6] disabled:opacity-60"
                >
                  <RefreshCw
                    size={14}
                    className={syncingExcel ? "animate-spin" : ""}
                  />
                  {syncingExcel ? "Syncing..." : "Sync"}
                </button>
                <a
                  href="/api/excel/download"
                  download="Recruitment_Tracker.xlsx"
                  className="flex h-11 shrink-0 items-center gap-2 bg-[#b9efdc] px-3.5 text-xs font-medium text-[#173b2e] transition hover:bg-[#a3e5ce]"
                >
                  Export <Download size={15} />
                </a>
              </div>
            </div>

            {mobileMenuOpen && (
              <nav
                aria-label="Mobile navigation"
                className="mt-4 grid grid-cols-2 gap-1.5 border border-[#e3dcd2] bg-[#f7f2ea] p-2.5 sm:hidden"
              >
                {navigation.map(({ key, label, icon: Icon }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setActive(key);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex items-center gap-2 px-3 py-2 text-left text-xs ${
                      active === key
                        ? "bg-[#242321] text-white"
                        : "bg-white text-[#39352f]"
                    }`}
                  >
                    <Icon size={14} />
                    <span className="truncate">{label}</span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setDark(!dark)}
                  className="flex items-center gap-2 bg-white px-3 py-2 text-left text-xs text-[#39352f]"
                >
                  {dark ? <Moon size={14} /> : <Sun size={14} />}
                  <span>{dark ? "Light mode" : "Dark mode"}</span>
                </button>
              </nav>
            )}

            {excelStatus.pending && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-[#d6b06b] bg-[#f8e2b9] px-4 py-3 text-xs text-[#6b4810]">
                <span>
                  <strong>Excel sync pending:</strong>{" "}
                  {excelStatus.lastError ??
                    "Workbook write failed. Your database changes are safely saved."}
                </span>
                <button
                  type="button"
                  disabled={syncingExcel}
                  onClick={() => void handleRetryExcelSync()}
                  className="bg-[#242321] px-3 py-1.5 text-[11px] font-medium text-white hover:bg-black disabled:opacity-60"
                >
                  {syncingExcel ? "Retrying..." : "Retry Excel Sync"}
                </button>
              </div>
            )}

            {banner && (
              <div
                className={`mt-4 flex items-center justify-between gap-3 border px-4 py-3 text-xs ${
                  banner.tone === "error"
                    ? "border-[#d88b86] bg-[#fdeaea] text-[#7a2320]"
                    : banner.tone === "success"
                    ? "border-[#9ad9c2] bg-[#e7f7f0] text-[#173b2e]"
                    : "border-[#d7cbbd] bg-[#f2ece3] text-[#39352f]"
                }`}
              >
                <span>{banner.text}</span>
                <button
                  type="button"
                  onClick={() => setBanner(null)}
                  aria-label="Dismiss notification"
                >
                  <X size={15} />
                </button>
              </div>
            )}
          </header>

          <div
            className={`flex min-h-0 flex-1 flex-col px-5 pb-5 sm:px-8 lg:px-10 ${
              isDashboard ? "lg:overflow-hidden" : ""
            }`}
          >
            {active === "SETTINGS" ? (
              <div className="space-y-5">
                <section className="bg-[#f2ece3] p-6">
                  <h2 className="text-xl font-semibold">Appearance</h2>
                  <p className="mt-2 text-sm text-[#827b73]">
                    Switch between the light and dark visual previews.
                  </p>
                  <button
                    type="button"
                    onClick={() => setDark(!dark)}
                    className="mt-5 bg-[#242321] px-4 py-3 text-sm text-white"
                  >
                    Toggle appearance
                  </button>
                </section>

                <section className="border border-[#e9dfd2] bg-white p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eee8df] pb-4">
                    <div>
                      <h2 className="text-lg font-semibold text-[#292725]">
                        Backup &amp; Recovery
                      </h2>
                      <p className="mt-1 text-xs text-[#756c61]">
                        Weekly Friday backups (retaining latest 30) with startup
                        missed-backup checks. Stored in <code>backups/</code>.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={creatingBackup}
                      onClick={() => void handleCreateManualBackup()}
                      className="flex items-center gap-2 bg-[#242321] px-4 py-2.5 text-xs font-medium text-white hover:bg-black disabled:opacity-60"
                    >
                      <HardDriveDownload size={15} />
                      {creatingBackup ? "Creating..." : "Create Backup Now"}
                    </button>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="bg-[#faf7f1] p-3">
                      <p className="text-[10px] text-[#827b73]">
                        Current Weekly Period
                      </p>
                      <p className="mt-1 text-xs font-semibold text-[#292725]">
                        {backupStatus?.latestFridayPeriod ?? "—"} (Friday)
                      </p>
                    </div>
                    <div className="bg-[#faf7f1] p-3">
                      <p className="text-[10px] text-[#827b73]">
                        Last Weekly Backup Period
                      </p>
                      <p className="mt-1 text-xs font-semibold text-[#292725]">
                        {backupStatus?.lastBackupPeriod ?? "None yet"}
                      </p>
                    </div>
                    <div className="bg-[#faf7f1] p-3">
                      <p className="text-[10px] text-[#827b73]">
                        Last Backup Time
                      </p>
                      <p className="mt-1 text-xs font-semibold text-[#292725]">
                        {backupStatus?.lastBackupAt
                          ? new Date(backupStatus.lastBackupAt).toLocaleString()
                          : "—"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#665f56]">
                      Available Backups ({backupStatus?.backups.length ?? 0})
                    </h3>
                    {!backupStatus || backupStatus.backups.length === 0 ? (
                      <p className="border border-dashed border-[#d7cbbd] bg-[#faf7f1] p-4 text-xs text-[#827b73]">
                        No backups found yet.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#eee8df] border border-[#eee8df]">
                        {backupStatus.backups.map((b) => (
                          <div
                            key={b.filename}
                            className="flex flex-wrap items-center justify-between gap-3 p-3 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-medium text-[#292725]">
                                {b.filename}
                              </p>
                              <p className="mt-0.5 text-[11px] text-[#756c61]">
                                {b.kind.toUpperCase()} · {b.recordCount} records ·{" "}
                                {Math.max(1, Math.round(b.sizeBytes / 1024))} KB ·
                                Integrity: {b.integrityCheck}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setRestoreTarget(b.filename)}
                              className="flex items-center gap-1.5 border border-[#d7cbbd] bg-[#f2ece3] px-3 py-1.5 text-xs font-medium text-[#292725] hover:bg-[#e8dfd2]"
                            >
                              <RotateCcw size={13} /> Restore
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>

                <section className="border border-[#e9dfd2] bg-white p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-semibold text-[#292725]">
                        Initial Recruitment Data
                      </h2>
                      <p className="mt-1 text-xs text-[#756c61]">
                        Idempotently import the 58 initial recruitment records
                        without overwriting or duplicating existing entries.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={importingSeed}
                      onClick={() => void handleImportSeedData()}
                      className="bg-[#242321] px-4 py-2.5 text-xs font-medium text-white hover:bg-black disabled:opacity-60"
                    >
                      {importingSeed ? "Importing..." : "Import Initial Data"}
                    </button>
                  </div>
                </section>
              </div>
            ) : active === "HISTORY" ? (
              <HistoryView history={historyItems} loading={loading} />
            ) : active === "ARCHIVE" ? (
              <CategoryView
                mode="archive"
                records={archivedRecords}
                loading={loading}
                initialSearch={query}
                onAddNew={openAddModal}
                onSelectRecord={setDetailRecord}
                onEdit={openEditModal}
                onMove={handleMoveRecord}
                onArchive={handleArchiveRecord}
                onRestore={handleRestoreRecord}
                onRequestDelete={setDeleteTarget}
              />
            ) : active !== "DASHBOARD" ? (
              <CategoryView
                mode="category"
                category={active}
                records={activeRecords}
                loading={loading}
                initialSearch={query}
                onAddNew={openAddModal}
                onSelectRecord={setDetailRecord}
                onEdit={openEditModal}
                onMove={handleMoveRecord}
                onArchive={handleArchiveRecord}
                onRestore={handleRestoreRecord}
                onRequestDelete={setDeleteTarget}
              />
            ) : (
              <div className="flex min-h-0 flex-1 flex-col gap-6">
                {/* Row 1: 3 Summary Metric Cards */}
                <div className="grid shrink-0 grid-cols-1 gap-3 md:grid-cols-3">
                  {[
                    {
                      title: "Applications to Apply",
                      target: "TO_APPLY" as NavKey,
                      value: loading ? "…" : String(counts.byCategory.TO_APPLY),
                      note:
                        counts.closingSoon > 0
                          ? `${counts.closingSoon} closing soon or overdue`
                          : "Active opportunities",
                      color: "pink",
                      icon: BriefcaseBusiness,
                    },
                    {
                      title: "Upcoming Exams",
                      target: "UPCOMING_EXAM" as NavKey,
                      value: loading
                        ? "…"
                        : String(counts.byCategory.UPCOMING_EXAM),
                      note: "Exams on your tracker",
                      color: "yellow",
                      icon: CalendarDays,
                    },
                    {
                      title: "Results Awaited",
                      target: "WAITING_FOR_RESULTS" as NavKey,
                      value: loading
                        ? "…"
                        : String(counts.byCategory.WAITING_FOR_RESULTS),
                      note: `${counts.totalActive} total active records`,
                      color: "purple",
                      icon: FileClock,
                    },
                  ].map(({ title, target, value, note, color, icon: Icon }) => (
                    <div key={title} className="bg-[#f1ece3] p-2">
                      <div className="flex items-center justify-between px-2.5 pb-1.5 pt-0.5">
                        <div className="flex items-center gap-2">
                          <span className={`h-3 w-[4px] ${tones[color]}`} />
                          <h2 className="text-xs font-medium text-[#39352f]">
                            {title}
                          </h2>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActive(target)}
                          title={`Open ${title}`}
                          className="text-[#81796f] hover:text-black"
                        >
                          <ArrowUpRight size={17} />
                        </button>
                      </div>

                      <div className={`p-3.5 ${tones[color]}`}>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[28px] font-semibold leading-none tracking-[-0.06em] text-[#242321]">
                            {value}
                          </p>
                          <span className="flex h-8 w-8 items-center justify-center bg-white/65 text-[#292725]">
                            <Icon size={16} />
                          </span>
                        </div>
                        <div className="mt-2.5">
                          <p className="text-xs text-[#51483f]">{note}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Row 2: 2 Equal Side-by-Side Panels filling remaining viewport height */}
                <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-2">
                  {/* Left: Applications (To Apply) — Clean Hairline SaaS Cards + Status Rails */}
                  <section className="flex min-h-0 flex-col border border-[#e5ddd2] bg-white p-4 sm:p-5">
                    <SectionTitle
                      title="Applications (To Apply)"
                      subtitle="Closing within 7 days or overdue."
                      actionLabel="View all"
                      onAction={() => setActive("TO_APPLY")}
                    />
                    <div className="min-h-0 flex-1 space-y-2.5 overflow-hidden">
                      {loading ? (
                        <div className="bg-[#faf7f1] p-6 text-center text-xs text-[#827b73]">
                          Loading applications...
                        </div>
                      ) : toApplyList.length === 0 ? (
                        <div className="border border-dashed border-[#d7cbbd] bg-[#faf7f1] p-6 text-center">
                          <p className="text-xs font-medium text-[#39352f]">
                            No applications closing in the next 7 days.
                          </p>
                          <button
                            type="button"
                            onClick={() => setActive("TO_APPLY")}
                            className="mt-3 inline-flex items-center gap-1.5 bg-[#242321] px-3.5 py-2 text-xs font-medium text-white"
                          >
                            View all To Apply
                          </button>
                        </div>
                      ) : (
                        toApplyList.map((item) => {
                          const deadline = getDeadlineUrgency(
                            item.closingDateExact
                          );
                          const badgeCls =
                            deadline.urgency === "red"
                              ? "bg-[#242321] text-white"
                              : deadline.urgency === "amber"
                              ? "bg-[#fde68a] text-[#3d2c00]"
                              : "bg-[#f2ece3] text-[#51483f]";
                          const railCls =
                            deadline.urgency === "red"
                              ? "border-l-4 border-l-[#242321]"
                              : deadline.urgency === "amber"
                              ? "border-l-4 border-l-[#b45309]"
                              : "";
                          return (
                            <div
                              key={item.id}
                              role="button"
                              tabIndex={0}
                              onClick={() => setDetailRecord(item)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  setDetailRecord(item);
                                }
                              }}
                              className={`group flex cursor-pointer items-center justify-between gap-3 border border-[#e5ddd2] bg-[#fcfaf7] p-3 transition hover:border-[#242321]/40 focus:outline-2 focus:outline-[#242321] ${railCls}`}
                            >
                              <div className="flex min-w-0 flex-1 items-center gap-3">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-[#f4c7c6] text-[#292725]">
                                  <Building2 size={16} />
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-[#1c1b19]">
                                    {item.institute}
                                  </p>
                                  <p className="mt-0.5 truncate text-xs text-[#51483f]">
                                    {item.post}
                                  </p>
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-4">
                                <div className="flex flex-col items-start gap-1">
                                  {item.closingDateExact && (
                                    <span
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold ${badgeCls}`}
                                    >
                                      {deadline.urgency === "red" ? (
                                        <AlertCircle size={12} />
                                      ) : deadline.urgency === "amber" ? (
                                        <Clock size={12} />
                                      ) : null}
                                      {deadline.label}
                                    </span>
                                  )}
                                  <span className="text-xs font-medium text-[#51483f]">
                                    {formatDisplayDate(
                                      item.closingDateExact,
                                      item.closingDateText
                                    ) || "No date"}
                                  </span>
                                </div>

                                <div className="hidden min-w-[92px] text-right sm:block">
                                  <p className="truncate text-xs font-medium text-[#292725]">
                                    {item.fees === "0"
                                      ? "Free (₹0)"
                                      : item.fees || "Fee: —"}
                                  </p>
                                  <p className="mt-0.5 truncate text-xs text-[#827b73]">
                                    {item.vacancies
                                      ? `${item.vacancies} vacancies`
                                      : "Vacancies: —"}
                                  </p>
                                </div>

                                <span className="hidden text-xs font-medium text-[#51483f] opacity-0 transition group-hover:opacity-100 xl:inline">
                                  Open →
                                </span>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </section>

                  {/* Right: Upcoming Exams — Matching Hairline SaaS Cards + Blue Status Rails */}
                  <section className="flex min-h-0 flex-col border border-[#e5ddd2] bg-white p-4 sm:p-5">
                    <SectionTitle
                      title="Upcoming Exams"
                      subtitle="Exams within 7 days."
                      actionLabel="View all"
                      onAction={() => setActive("UPCOMING_EXAM")}
                    />
                    <div className="min-h-0 flex-1 space-y-2.5 overflow-hidden">
                      {loading ? (
                        <div className="bg-[#faf7f1] p-6 text-center text-xs text-[#827b73]">
                          Loading upcoming exams...
                        </div>
                      ) : upcomingExams.length === 0 ? (
                        <div className="border border-dashed border-[#d7cbbd] bg-[#faf7f1] p-6 text-center">
                          <p className="text-xs font-medium text-[#39352f]">
                            No exams scheduled within 7 days.
                          </p>
                          <button
                            type="button"
                            onClick={() => setActive("UPCOMING_EXAM")}
                            className="mt-3 inline-flex items-center gap-1.5 bg-[#242321] px-3.5 py-2 text-xs font-medium text-white"
                          >
                            View all Upcoming Exams
                          </button>
                        </div>
                      ) : (
                        upcomingExams.map((exam) => {
                          const passed = isPastExactDate(exam.examDateExact);
                          const countdown = getDeadlineUrgency(
                            exam.examDateExact
                          );
                          const examBadgeText = passed
                            ? "Exam passed"
                            : countdown.label === "Closes today"
                            ? "Exam today"
                            : countdown.label.replace("Due in ", "In ");
                          const examBadgeCls = passed
                            ? "border border-[#d7cbbd] bg-[#f2ece3] text-[#51483f]"
                            : countdown.urgency === "red"
                            ? "bg-[#242321] text-white"
                            : "bg-[#dbeafe] text-[#1e3a8a]";
                          const examRailCls = passed
                            ? "border-l-4 border-l-[#a49a8e]"
                            : countdown.urgency === "red"
                            ? "border-l-4 border-l-[#242321]"
                            : "border-l-4 border-l-[#2563eb]";
                          return (
                            <div
                              key={exam.id}
                              role="button"
                              tabIndex={0}
                              onClick={() => setDetailRecord(exam)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  setDetailRecord(exam);
                                }
                              }}
                              className={`group flex cursor-pointer items-center justify-between gap-3 border border-[#e5ddd2] bg-[#fcfaf7] p-3 transition hover:border-[#242321]/40 focus:outline-2 focus:outline-[#242321] ${examRailCls}`}
                            >
                              <div className="flex min-w-0 flex-1 items-center gap-3">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center bg-[#d8d1fa] text-[#292725]">
                                  <GraduationCap size={17} />
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-[#1c1b19]">
                                    {exam.institute}
                                  </p>
                                  <p className="mt-0.5 truncate text-xs text-[#51483f]">
                                    {exam.post}
                                    {exam.duration ? ` · ${exam.duration}` : ""}
                                    {exam.vacancies
                                      ? ` · ${exam.vacancies} vacancies`
                                      : ""}
                                  </p>
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-4">
                                <div className="flex flex-col items-end gap-1">
                                  {exam.examDateExact && (
                                    <span
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold ${examBadgeCls}`}
                                    >
                                      {passed ? (
                                        <Check size={12} />
                                      ) : countdown.urgency === "red" ? (
                                        <AlertCircle size={12} />
                                      ) : (
                                        <CalendarDays size={12} />
                                      )}
                                      {examBadgeText}
                                    </span>
                                  )}
                                  <span className="text-xs font-medium text-[#51483f]">
                                    {formatDisplayDate(
                                      exam.examDateExact,
                                      exam.examDateText
                                    ) || "Exam date TBA"}
                                  </span>
                                </div>

                                <span className="hidden text-xs font-medium text-[#51483f] opacity-0 transition group-hover:opacity-100 xl:inline">
                                  Open →
                                </span>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </section>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {formOpen && (
        <RecordFormModal
          key={`${editingRecord?.id ?? "new"}-${formCategory}`}
          open={formOpen}
          initialCategory={formCategory}
          editingRecord={editingRecord}
          payLevelSuggestions={payLevels}
          onClose={() => setFormOpen(false)}
          onSaved={(saved) => {
            setBanner({
              tone: "success",
              text: `${editingRecord ? "Updated" : "Created"} "${saved.institute} — ${saved.post}".`,
            });
            void loadAllData();
          }}
        />
      )}

      <RecordDetailModal
        record={detailRecord}
        onClose={() => setDetailRecord(null)}
        onEdit={openEditModal}
        onMove={handleMoveRecord}
        onArchive={handleArchiveRecord}
        onRestore={handleRestoreRecord}
        onRequestDelete={setDeleteTarget}
      />

      <ConfirmDialog
        open={Boolean(restoreTarget)}
        title="Restore database from backup?"
        description={
          restoreTarget
            ? `This will replace the current SQLite database with "${restoreTarget}". A safety snapshot of your current database will be saved in data/ first.`
            : ""
        }
        confirmLabel="Restore Backup"
        confirmTone="primary"
        busy={restoringBackup}
        onConfirm={() => void handleConfirmRestoreBackup()}
        onCancel={() => setRestoreTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete record permanently?"
        description={
          deleteTarget
            ? `This will permanently delete "${deleteTarget.institute} — ${deleteTarget.post}" from SQLite. Its change history entry will be preserved. Consider archiving instead if you might need it later.`
            : ""
        }
        confirmLabel="Delete Permanently"
        busy={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </main>
  );
}

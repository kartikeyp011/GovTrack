"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Image from "next/image";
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
  UserCircle2,
  ChevronRight,
  FolderOpen,
} from "lucide-react";
import {
  CATEGORY_LABELS,
  formatDisplayDate,
  formatExamDuration,
  formatRelativeSyncTime,
  getDeadlineUrgency,
  isPastExactDate,
  isWithinDayWindow,
  type ChangeHistoryDTO,
  type RecordCategory,
  type RecordDTO,
} from "@/lib/types";
import { CategoryView } from "@/components/CategoryView";
import { DashboardCalendar } from "@/components/DashboardCalendar";
import { HistoryView } from "@/components/HistoryView";
import { ProfileView } from "@/components/ProfileView";
import { DocumentsView } from "@/components/DocumentsView";
import { RecordFormModal } from "@/components/RecordFormModal";
import { RecordDetailModal } from "@/components/RecordDetailModal";
import {
  QuickCredentialsModal,
  type QuickCredentialsTarget,
} from "@/components/QuickCredentialsModal";
import { MoveRecordModal, type MoveTarget } from "@/components/MoveRecordModal";
import { GptUpdateModal } from "@/components/GptUpdateModal";
import {
  buildExamApplyGuidePrompt,
  buildGptPrompt,
  openChatGptWithPrompt,
  type GptCheckCategory,
} from "@/lib/gptUpdates";
import { OpenAiIcon } from "@/components/OpenAiIcon";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { NAV_PATHS, navKeyFromPathname, type NavKey } from "@/lib/routes";

const navigation: Array<{
  key: NavKey;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { key: "DASHBOARD", label: "Dashboard", icon: LayoutDashboard },
  { key: "TO_APPLY", label: "Applications to Apply", icon: BriefcaseBusiness },
  { key: "UPCOMING_EXAM", label: "Upcoming Exams", icon: CalendarDays },
  { key: "WAITING_FOR_RESULTS", label: "Results Awaited", icon: Clock3 },
  { key: "DECLARED_RESULTS", label: "Declared Results", icon: CheckCircle2 },
  {
    key: "NOTIFICATION_TO_COME",
    label: "Expected Notifications",
    icon: Bell,
  },
  { key: "REJECTED_POSTS", label: "Rejected / Ineligible", icon: Ban },
  { key: "DOCUMENTS", label: "Documents", icon: FolderOpen },
  { key: "ARCHIVE", label: "Archive", icon: Archive },
  { key: "HISTORY", label: "Change History", icon: History },
  { key: "PROFILE", label: "My Profile", icon: UserCircle2 },
];

const tones: Record<string, string> = {
  pink: "border-[#fda4af] bg-[#ffe4e6]",
  yellow: "border-[#fde047] bg-[#fef9c3]",
  purple: "border-[#c4b5fd] bg-[#ede9fe]",
  blue: "border-[#93c5fd] bg-[#dbeafe]",
  orange: "border-[#fdba74] bg-[#ffedd5]",
  mint: "border-[#6ee7b7] bg-[#d1fae5]",
};

function SectionTitle({
  title,
  subtitle,
  accentClass,
  actionLabel,
  onAction,
}: {
  title: string;
  subtitle: string;
  accentClass?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="mb-5 flex items-center justify-between gap-3">
      <div>
        <div className="flex items-center gap-2">
          {accentClass && (
            <span className={`h-4 w-1.5 rounded-full ${accentClass}`} />
          )}
          <h2 className="text-[17px] font-semibold tracking-tight text-[#111827]">
            {title}
          </h2>
        </div>
        <p className="mt-0.5 text-xs text-[#4B5563]">{subtitle}</p>
      </div>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="shrink-0 text-xs font-medium text-[#374151] transition hover:text-black"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

const THEME_STORAGE_KEY = "govtrack-theme";
const THEME_CHANGE_EVENT = "govtrack-theme-change";

function subscribeTheme(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(THEME_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(THEME_CHANGE_EVENT, onChange);
  };
}

function getThemeSnapshot(): boolean {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === "dark";
  } catch {
    return false;
  }
}

function getServerThemeSnapshot(): boolean {
  return false;
}

export function GovTrackApp({
  initialActive = "DASHBOARD",
}: {
  initialActive?: NavKey;
}) {
  const [active, setActiveState] = useState<NavKey>(initialActive);

  const setActive = useCallback((next: NavKey) => {
    setActiveState(next);
    const targetPath = NAV_PATHS[next];
    if (typeof window !== "undefined" && window.location.pathname !== targetPath) {
      window.history.pushState(null, "", targetPath);
    }
  }, []);

  useEffect(() => {
    function onPopState() {
      setActiveState(navKeyFromPathname(window.location.pathname));
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);
  const [query, setQuery] = useState("");
  const dark = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );
  const setDark = useCallback((next: boolean) => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next ? "dark" : "light");
    } catch {
      // localStorage unavailable
    }
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  }, []);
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

  useEffect(() => {
    if (!banner) return;
    const timer = window.setTimeout(() => {
      setBanner(null);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [banner]);

  const [formOpen, setFormOpen] = useState(false);
  const [formCategory, setFormCategory] =
    useState<RecordCategory>("TO_APPLY");
  const [editingRecord, setEditingRecord] = useState<RecordDTO | null>(null);
  const [detailRecord, setDetailRecord] = useState<RecordDTO | null>(null);
  const [detailClosing, setDetailClosing] = useState(false);

  const closeDetailGracefully = useCallback(() => {
    setDetailClosing(true);
    window.setTimeout(() => {
      setDetailRecord(null);
      setDetailClosing(false);
    }, 200);
  }, []);
  const [topCollapsed, setTopCollapsed] = useState(true);
  const [quickCredsTarget, setQuickCredsTarget] =
    useState<QuickCredentialsTarget | null>(null);
  const [moveTarget, setMoveTarget] = useState<MoveTarget | null>(null);
  const [gptCheckCategory, setGptCheckCategory] =
    useState<GptCheckCategory | null>(null);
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

  function handleOpenGptCheck(cat: GptCheckCategory) {
    openChatGptWithPrompt(buildGptPrompt(cat, activeRecords));
    setGptCheckCategory(cat);
  }

  function handleMoveRecord(
    record: RecordDTO,
    targetCategory: RecordCategory
  ) {
    setMoveTarget({ record, targetCategory });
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

  async function revertHistoryById(
    recordId: string,
    historyId: string,
    recordLabel: string
  ) {
    try {
      const res = await fetch(`/api/records/${recordId}/revert`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ historyId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({
          tone: "error",
          text: data.error ?? "Failed to revert change.",
        });
        return;
      }
      if (data.record && detailRecord?.id === recordId) {
        setDetailRecord(data.record as RecordDTO);
      }
      setBanner({
        tone: "success",
        text: `Reverted change on "${recordLabel}".`,
      });
      await loadAllData();
    } catch {
      setBanner({ tone: "error", text: "Network error while reverting change." });
    }
  }

  async function handleRevertHistory(record: RecordDTO, historyId: string) {
    await revertHistoryById(
      record.id,
      historyId,
      `${record.institute} — ${record.post}`
    );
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
    let overdue = 0;
    let closingSoon = 0;

    for (const r of activeRecords) {
      byCategory[r.category] += 1;
      if (r.category === "TO_APPLY" && r.closingDateExact) {
        const { diffDays } = getDeadlineUrgency(r.closingDateExact);
        if (diffDays !== null) {
          if (diffDays < 0) overdue += 1;
          else if (diffDays <= 7) closingSoon += 1;
        }
      }
    }
    return {
      totalActive: activeRecords.length,
      byCategory,
      overdue,
      closingSoon,
    };
  }, [activeRecords]);

  const toApplyList = useMemo(() => {
    return activeRecords
      .filter((r) => {
        if (r.category !== "TO_APPLY" || !r.closingDateExact) return false;
        const { diffDays } = getDeadlineUrgency(r.closingDateExact);
        return diffDays !== null && diffDays <= 7;
      })
      .sort((a, b) =>
        (a.closingDateExact ?? "").localeCompare(b.closingDateExact ?? "")
      )
      .slice(0, 10);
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
      .slice(0, 10);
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

  const nextMilestone = useMemo(() => {
    const candidates: Array<{
      record: RecordDTO;
      kind: "apply" | "exam";
      diffDays: number;
    }> = [];

    for (const r of activeRecords) {
      if (r.category === "TO_APPLY" && r.closingDateExact) {
        const { diffDays } = getDeadlineUrgency(r.closingDateExact);
        if (diffDays !== null && diffDays >= 0) {
          candidates.push({ record: r, kind: "apply", diffDays });
        }
      } else if (r.category === "UPCOMING_EXAM" && r.examDateExact) {
        const { diffDays } = getDeadlineUrgency(r.examDateExact);
        if (diffDays !== null && diffDays >= 0) {
          candidates.push({ record: r, kind: "exam", diffDays });
        }
      }
    }

    if (candidates.length === 0) return null;
    candidates.sort((a, b) => a.diffDays - b.diffDays);
    const best = candidates[0];
    const when =
      best.diffDays === 0
        ? "today"
        : best.diffDays === 1
        ? "tomorrow"
        : `in ${best.diffDays}d`;
    const prefix = best.kind === "apply" ? "Next deadline" : "Next exam";
    return {
      ...best,
      text: `${prefix}: ${best.record.institute} ${when}`,
    };
  }, [activeRecords]);

  const defaultAddCategory: RecordCategory =
    active !== "DASHBOARD" &&
    active !== "DOCUMENTS" &&
    active !== "ARCHIVE" &&
    active !== "HISTORY" &&
    active !== "PROFILE" &&
    active !== "SETTINGS"
      ? active
      : "TO_APPLY";

  const isDashboard = active === "DASHBOARD";

  return (
    <main
      className={`relative ${
        isDashboard ? "min-h-screen lg:h-screen lg:overflow-hidden" : "min-h-screen"
      } overflow-x-clip ${
        dark ? "govtrack-dark bg-[#14161a]" : "bg-[#fda4af]"
      } p-0 transition-colors`}
    >
      <div
        className={`relative mx-auto flex ${
          isDashboard
            ? "min-h-screen overflow-hidden lg:h-full"
            : "min-h-screen overflow-x-clip"
        } w-full max-w-none border-0 ${
          dark
            ? "border-[#383e4a] bg-[#1e2127] text-[#f5f7fa]"
            : "border-white/70 bg-[#fcfaf7] text-[#292725]"
        }`}
      >
        <aside
          className={`sticky top-0 z-10 hidden h-screen w-[78px] shrink-0 flex-col items-center justify-between border-r pb-3 pt-6 sm:flex sm:pb-4 sm:pt-7 lg:w-[92px] ${
            dark
              ? "border-[#2c313b] bg-[#181a1f]"
              : "border-[#dcd2c4] bg-[#fcfaf7] shadow-[2px_0_10px_rgba(0,0,0,0.05)]"
          }`}
        >
          <div className="mb-4 flex w-full shrink-0 flex-col items-center">
            <button
              type="button"
              title="GovTrack Dashboard"
              aria-label="GovTrack Dashboard"
              onClick={() => setActive("DASHBOARD")}
              className={`group flex h-10 w-11 items-center justify-center rounded-xl transition ${
                dark ? "text-[#f3eee8]" : "text-[#18181b]"
              }`}
            >
              <Image
                src="/k-logo.png"
                alt="GovTrack"
                width={46}
                height={46}
                priority
                className={`h-11 w-11 object-contain transition ${
                  dark ? "brightness-0 invert opacity-95" : ""
                }`}
              />
            </button>
          </div>

          {navigation.map(({ key, label, icon: Icon }) => (
            <div
              key={key}
              className={`flex w-full shrink-0 flex-col items-center ${
                key === "PROFILE" ? "mt-4" : ""
              }`}
            >
              <button
                type="button"
                title={label}
                aria-label={label}
                onClick={() => setActive(key)}
                className={`group relative flex h-10 w-11 items-center justify-center rounded-xl transition ${
                  active === key
                    ? dark
                      ? "bg-[#2e333d] text-[#f5f7fa] ring-1 ring-[#4b5363]"
                      : "bg-[#242321] text-white shadow-md"
                    : dark
                    ? "text-[#b6bfce] hover:bg-[#262a32] hover:text-[#ffffff]"
                    : "text-[#81796f] hover:bg-[#f0e9df] hover:text-[#292725]"
                }`}
              >
                <Icon size={20} strokeWidth={1.8} />
                <span className="pointer-events-none absolute left-[54px] z-30 hidden whitespace-nowrap rounded-lg bg-[#242321] px-3 py-2 text-xs text-white shadow-lg group-hover:block">
                  {label}
                </span>
              </button>
            </div>
          ))}

          <button
            type="button"
            title="Toggle light/dark appearance"
            onClick={() => setDark(!dark)}
            className={`flex h-10 w-11 shrink-0 items-center justify-center rounded-xl transition ${
              dark
                ? "bg-[#262a32] text-[#f5f7fa] ring-1 ring-[#3d4452] hover:bg-[#323843]"
                : "bg-[#f0e9df] text-[#655d53] hover:bg-[#e9dfd3]"
            }`}
          >
            {dark ? <Moon size={20} /> : <Sun size={20} />}
          </button>

          <button
            type="button"
            title="Settings"
            onClick={() => setActive("SETTINGS")}
            className={`flex h-10 w-11 shrink-0 items-center justify-center rounded-xl transition ${
              active === "SETTINGS"
                ? dark
                  ? "bg-[#2e333d] text-[#f5f7fa] ring-1 ring-[#4b5363]"
                  : "bg-[#242321] text-white"
                : dark
                ? "text-[#b6bfce] hover:bg-[#262a32] hover:text-[#ffffff]"
                : "text-[#81796f] hover:bg-[#f0e9df]"
            }`}
          >
            <Settings size={20} />
          </button>
        </aside>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <header
            className={`shrink-0 px-5 sm:px-8 lg:px-10 ${
              !isDashboard
                ? mobileMenuOpen || excelStatus.pending || banner
                  ? "pb-3 pt-3 sm:pb-4 sm:pt-4"
                  : "p-0"
                : "pb-6 pt-6 sm:pb-7 sm:pt-7"
            }`}
          >
            {isDashboard ? (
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
                <div className="flex flex-col items-start">
                  <h1 className="text-[23px] font-medium tracking-[-0.045em] sm:text-[30px]">
                    Welcome back, <span className="font-bold">Kartikey!</span>
                  </h1>
                  {nextMilestone && (
                    <button
                      type="button"
                      onClick={() => setDetailRecord(nextMilestone.record)}
                      title={`Open ${nextMilestone.record.institute} — ${nextMilestone.record.post}`}
                      className={`mt-1.5 inline-flex items-center gap-2 rounded-full border px-3 py-0.5 text-xs font-semibold transition hover:opacity-90 ${
                        nextMilestone.kind === "apply"
                          ? "border-[#eab308] bg-[#fef9c3] text-[#854d0e]"
                          : "border-[#93c5fd] bg-[#dbeafe] text-[#1e40af]"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 animate-pulse rounded-full ${
                          nextMilestone.kind === "apply"
                            ? "bg-[#facc15]"
                            : "bg-[#2563eb]"
                        }`}
                      />
                      {nextMilestone.text}
                    </button>
                  )}
                </div>
              </div>

              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <div className="relative min-w-0 flex-1 sm:min-w-[220px] xl:w-[300px] xl:flex-none">
                  <label className="flex h-10 w-full items-center gap-2 rounded-xl border border-[#D1D5DB] bg-[#f2ece3] px-3">
                    <Search size={17} className="shrink-0 text-[#4B5563]" />
                    <input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") setQuery("");
                      }}
                      placeholder="Search all records..."
                      className="min-w-0 flex-1 bg-transparent text-sm text-[#111827] outline-none placeholder:text-[#4B5563]"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => setQuery("")}
                        aria-label="Clear search"
                      >
                        <X size={15} className="text-[#4B5563]" />
                      </button>
                    )}
                  </label>

                  {query.trim().length > 0 && (
                    <div className="absolute left-0 right-0 top-11 z-40 max-h-80 overflow-y-auto rounded-xl border border-[#D1D5DB] bg-[#fcfaf7] shadow-xl">
                      {globalSearchResults.length === 0 ? (
                        <p className="p-3 text-xs text-[#4B5563]">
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
                                  <p className="truncate text-sm font-semibold text-[#111827]">
                                    {rec.institute} — {rec.post}
                                  </p>
                                  {rec.notificationNumber && (
                                    <p className="truncate text-xs text-[#4B5563]">
                                      {rec.notificationNumber}
                                    </p>
                                  )}
                                </div>
                                <span className="shrink-0 rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-xs font-medium text-[#374151]">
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
                  className="flex h-10 shrink-0 items-center gap-2 rounded-xl bg-[#111827] px-4 text-xs font-medium text-white transition hover:bg-[#1f2937]"
                >
                  <Plus size={15} /> Add Record
                </button>
                <div className="group relative">
                  <button
                    type="button"
                    onClick={() => void handleRetryExcelSync()}
                    disabled={syncingExcel}
                    title={`Sync Excel · ${formatRelativeSyncTime(
                      excelStatus.lastSyncedAt
                    )}`}
                    aria-label={`Sync Recruitment_Tracker.xlsx (${formatRelativeSyncTime(
                      excelStatus.lastSyncedAt
                    )})`}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D1D5DB] bg-[#f2ece3] text-[#111827] transition hover:bg-[#e7dfd3] disabled:opacity-60"
                  >
                    <RefreshCw
                      size={16}
                      className={syncingExcel ? "animate-spin" : ""}
                    />
                  </button>
                  <span className="pointer-events-none absolute right-0 top-11 z-30 hidden whitespace-nowrap rounded-lg bg-[#111827] px-2.5 py-1.5 text-xs text-white shadow-lg group-hover:block group-focus-within:block">
                    {syncingExcel
                      ? "Syncing..."
                      : `Sync · ${formatRelativeSyncTime(
                          excelStatus.lastSyncedAt
                        )}`}
                  </span>
                </div>
                <a
                  href="/api/excel/download"
                  download="Recruitment_Tracker.xlsx"
                  title="Export Recruitment_Tracker.xlsx"
                  aria-label="Export Recruitment_Tracker.xlsx"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#34d399] bg-[#a7f3d0] text-[#065f46] transition hover:bg-[#6ee7b7]"
                >
                  <Download size={16} />
                </a>
              </div>
              </div>
            ) : (
              <div className="flex items-center sm:hidden">
                <button
                  type="button"
                  aria-label="Open navigation menu"
                  aria-expanded={mobileMenuOpen}
                  onClick={() => setMobileMenuOpen((prev) => !prev)}
                  className="flex h-10 w-10 items-center justify-center bg-[#f2ece3] text-[#292725]"
                >
                  {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
                </button>
              </div>
            )}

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
            className={`flex min-h-0 flex-1 flex-col ${
              isDashboard
                ? "px-5 pb-5 pt-1 sm:px-8 lg:overflow-hidden lg:px-10"
                : ""
            }`}
          >
            {active === "SETTINGS" ? (
              <div className="flex-1 space-y-5 bg-[#dbeafe] px-5 pb-6 pt-8 sm:px-8 sm:pb-8 sm:pt-10 lg:pt-12">
                <section className="border border-[#B8AEA0] bg-[#f2ece3] p-6">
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

                <section className="border border-[#B8AEA0] bg-white p-6">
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

                <section className="border border-[#B8AEA0] bg-white p-6">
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
            ) : active === "DOCUMENTS" ? (
              <DocumentsView
                records={activeRecords}
                onSelectRecord={setDetailRecord}
                onNotice={(tone, text) => setBanner({ tone, text })}
              />
            ) : active === "PROFILE" ? (
              <ProfileView
                onSavedNotice={(text) =>
                  setBanner({ tone: "success", text })
                }
              />
            ) : active === "HISTORY" ? (
              <HistoryView
                history={historyItems}
                loading={loading}
                onRevert={revertHistoryById}
              />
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
                onQuickEditCredentials={(rec, focusField) =>
                  setQuickCredsTarget({ record: rec, focusField })
                }
                onOpenGptCheck={handleOpenGptCheck}
              />
            ) : active !== "DASHBOARD" ? (
              <CategoryView
                key={active}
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
                onQuickEditCredentials={(rec, focusField) =>
                  setQuickCredsTarget({ record: rec, focusField })
                }
                onOpenGptCheck={handleOpenGptCheck}
              />
            ) : (
              <div className="flex min-h-0 flex-1 flex-col gap-4">
                {/* Row 1: 3 KPI Cards (Left) + Sleek Calendar (Right) */}
                <div
                  className={`grid shrink-0 grid-cols-1 gap-4 ${
                    topCollapsed
                      ? "lg:grid-cols-[1.35fr_1fr]"
                      : "lg:grid-cols-2"
                  }`}
                >
                  <div
                    className={
                      topCollapsed
                        ? "grid grid-cols-1 gap-2.5 sm:grid-cols-3"
                        : "flex flex-col gap-2.5"
                    }
                  >
                    {[
                      {
                        title: "Applications to Apply",
                        target: "TO_APPLY" as NavKey,
                        value: loading ? "…" : String(counts.byCategory.TO_APPLY),
                        subtitleNode:
                          counts.overdue > 0 ? (
                            <>
                              <span className="font-medium text-[#DC2626]">
                                {counts.overdue} overdue
                              </span>
                              {" · "}
                              <span>{counts.closingSoon} closing soon</span>
                            </>
                          ) : (
                            <span>{counts.closingSoon} closing soon</span>
                          ),
                        color: "yellow",
                        iconBoxCls:
                          "border border-[#ca8a04]/50 bg-[#facc15] text-[#111827]",
                        icon: BriefcaseBusiness,
                      },
                      {
                        title: "Upcoming Exams",
                        target: "UPCOMING_EXAM" as NavKey,
                        value: loading
                          ? "…"
                          : String(counts.byCategory.UPCOMING_EXAM),
                        subtitleNode: <span>Exams on your tracker</span>,
                        color: "blue",
                        iconBoxCls: "bg-[#2563eb] text-white",
                        icon: CalendarDays,
                      },
                      {
                        title: "Results Awaited",
                        target: "WAITING_FOR_RESULTS" as NavKey,
                        value: loading
                          ? "…"
                          : String(counts.byCategory.WAITING_FOR_RESULTS),
                        subtitleNode: (
                          <span>{counts.totalActive} total active records</span>
                        ),
                        color: "orange",
                        iconBoxCls: "bg-[#ea580c] text-white",
                        icon: FileClock,
                      },
                    ].map(
                      ({
                        title,
                        target,
                        value,
                        subtitleNode,
                        color,
                        iconBoxCls,
                        icon: Icon,
                      }) => (
                        <div
                          key={title}
                          role="button"
                          tabIndex={0}
                          onClick={() => setActive(target)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setActive(target);
                            }
                          }}
                          aria-label={`Open ${title}`}
                          className={`govtrack-pastel-surface group flex min-w-0 flex-1 cursor-pointer rounded-2xl border shadow-xs transition hover:-translate-y-0.5 hover:shadow-md focus:outline-2 focus:outline-[#111827] ${
                            topCollapsed
                              ? "flex-col justify-between gap-2.5 p-3.5"
                              : "items-center justify-between gap-3 px-4 py-3"
                          } ${tones[color]}`}
                        >
                          {topCollapsed ? (
                            <>
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex min-w-0 items-center gap-2">
                                  <span
                                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${iconBoxCls}`}
                                  >
                                    <Icon size={14} />
                                  </span>
                                  <h2 className="truncate text-xs font-semibold text-[#111827]">
                                    {title}
                                  </h2>
                                </div>
                                <ChevronRight
                                  size={14}
                                  className="shrink-0 text-[#4b5563] transition group-hover:translate-x-0.5 group-hover:text-[#111827]"
                                />
                              </div>

                              <div className="flex flex-1 flex-col items-center justify-center py-1 text-center">
                                <p className="text-[42px] font-bold tabular-nums leading-none tracking-[-0.03em] text-[#111827]">
                                  {value}
                                </p>
                                <p className="mt-1.5 truncate text-[11px] font-medium text-[#374151]">
                                  {subtitleNode}
                                </p>
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="flex min-w-0 items-center gap-3">
                                <span
                                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${iconBoxCls}`}
                                >
                                  <Icon size={17} />
                                </span>
                                <div className="min-w-0">
                                  <h2 className="truncate text-sm font-semibold text-[#111827]">
                                    {title}
                                  </h2>
                                  <p className="truncate text-xs text-[#374151]">
                                    {subtitleNode}
                                  </p>
                                </div>
                              </div>
                              <div className="flex shrink-0 items-center gap-2 border-l border-[#111827]/15 pl-4">
                                <p className="text-3xl font-extrabold tabular-nums leading-none tracking-tight text-[#111827]">
                                  {value}
                                </p>
                                <ChevronRight
                                  size={15}
                                  className="text-[#4b5563] transition group-hover:translate-x-0.5 group-hover:text-[#111827]"
                                />
                              </div>
                            </>
                          )}
                        </div>
                      )
                    )}
                  </div>

                  <DashboardCalendar
                    records={activeRecords}
                    onSelectRecord={setDetailRecord}
                    collapsed={topCollapsed}
                    onToggleCollapse={() => setTopCollapsed((v) => !v)}
                  />
                </div>

                {/* Row 2: 2 Equal Side-by-Side Panels filling remaining viewport height */}
                <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-2">
                  {/* Left: Applications to Apply — Clean Rounded Container + Inner Status Pill */}
                  <section className="flex min-h-0 flex-col rounded-2xl border border-[#e5ddd2] bg-white p-4 shadow-xs sm:p-5">
                    <SectionTitle
                      title="Applications to Apply"
                      subtitle="Closing within 7 days or overdue."
                      accentClass="bg-[#eab308]"
                      actionLabel="View all"
                      onAction={() => setActive("TO_APPLY")}
                    />
                    <div
                      className={`min-h-0 flex-1 space-y-2.5 ${
                        topCollapsed ? "overflow-y-auto pr-1" : "overflow-hidden"
                      }`}
                    >
                      {loading ? (
                        <div className="bg-[#faf7f1] p-6 text-center text-xs text-[#4B5563]">
                          Loading applications...
                        </div>
                      ) : toApplyList.length === 0 ? (
                        <div className="border border-dashed border-[#D1D5DB] bg-[#faf7f1] p-6 text-center">
                          <p className="text-xs font-medium text-[#374151]">
                            No applications closing in the next 7 days.
                          </p>
                          <button
                            type="button"
                            onClick={() => setActive("TO_APPLY")}
                            className="mt-3 inline-flex items-center gap-1.5 bg-[#111827] px-3.5 py-2 text-xs font-medium text-white"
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
                            deadline.urgency === "urgent"
                              ? "govtrack-badge-urgent bg-[#ef4444] text-white"
                              : deadline.urgency === "warning"
                              ? "govtrack-badge-warning bg-[#f59e0b] text-white"
                              : "govtrack-badge-normal bg-[#10b981] text-white";
                          const feeText =
                            item.fees === "0"
                              ? "Free (₹0)"
                              : item.fees || "Fee: —";
                          const vacText = item.vacancies
                            ? `${item.vacancies} vacancies`
                            : "Vacancies: —";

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
                              className="group flex cursor-pointer flex-col gap-2.5 rounded-xl bg-[#fefce8] p-3 transition hover:-translate-y-0.5 hover:bg-[#fef9c3] hover:shadow-sm focus:outline-2 focus:outline-[#111827] md:flex-row md:items-center md:justify-between"
                            >
                              {/* Top row on mobile / Left on desktop */}
                              <div className="flex min-w-0 flex-1 items-center gap-3">
                                <span className="h-8 w-1 shrink-0 rounded-full bg-[#eab308]" />
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#fde047] text-[#111827]">
                                  <Building2 size={16} />
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-[#111827]">
                                    {item.institute}
                                  </p>
                                  <p className="mt-0.5 truncate text-xs text-[#4B5563]">
                                    {item.post}
                                  </p>
                                </div>
                              </div>

                              {/* Middle + Bottom rows on mobile / Right columns on desktop */}
                              <div className="flex flex-col gap-2 md:shrink-0 md:flex-row md:items-center md:gap-4">
                                <div className="flex flex-wrap items-center gap-2 md:flex-col md:items-start md:gap-1">
                                  {item.closingDateExact && (
                                    <span
                                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeCls}`}
                                    >
                                      {deadline.urgency === "urgent" ? (
                                        <AlertCircle size={12} />
                                      ) : (
                                        <Clock size={12} />
                                      )}
                                      {deadline.label}
                                    </span>
                                  )}
                                  <span className="text-xs font-medium text-[#374151]">
                                    {formatDisplayDate(
                                      item.closingDateExact,
                                      item.closingDateText
                                    ) || "No date"}
                                  </span>
                                </div>

                                <div className="flex items-center justify-between gap-3 md:min-w-[100px] md:flex-col md:items-end md:gap-0.5 md:text-right">
                                  <span
                                    tabIndex={0}
                                    title={`Application fee: ${feeText}`}
                                    aria-label={`Application fee: ${feeText}`}
                                    className="truncate text-xs font-medium text-[#111827]"
                                  >
                                    {feeText}
                                  </span>
                                  <span
                                    tabIndex={0}
                                    title={`Total vacancies: ${vacText}`}
                                    aria-label={`Total vacancies: ${vacText}`}
                                    className="truncate text-xs text-[#4B5563]"
                                  >
                                    {vacText}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openChatGptWithPrompt(
                                      buildExamApplyGuidePrompt(item)
                                    );
                                  }}
                                  aria-label={`Ask ChatGPT how to apply for ${item.institute} ${item.post}`}
                                  title="Ask ChatGPT step-by-step guide to apply"
                                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#fde047] bg-white text-[#111827] shadow-2xs transition hover:bg-[#fef9c3]"
                                >
                                  <OpenAiIcon className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </section>

                  {/* Right: Upcoming Exams — Clean Rounded Container + Inner Status Pill */}
                  <section className="flex min-h-0 flex-col rounded-2xl border border-[#e5ddd2] bg-white p-4 shadow-xs sm:p-5">
                    <SectionTitle
                      title="Upcoming Exams"
                      subtitle="Exams within 7 days."
                      accentClass="bg-[#3b82f6]"
                      actionLabel="View all"
                      onAction={() => setActive("UPCOMING_EXAM")}
                    />
                    <div
                      className={`min-h-0 flex-1 space-y-2.5 ${
                        topCollapsed ? "overflow-y-auto pr-1" : "overflow-hidden"
                      }`}
                    >
                      {loading ? (
                        <div className="bg-[#faf7f1] p-6 text-center text-xs text-[#4B5563]">
                          Loading upcoming exams...
                        </div>
                      ) : upcomingExams.length === 0 ? (
                        <div className="border border-dashed border-[#D1D5DB] bg-[#faf7f1] p-6 text-center">
                          <p className="text-xs font-medium text-[#374151]">
                            No exams scheduled within 7 days.
                          </p>
                          <button
                            type="button"
                            onClick={() => setActive("UPCOMING_EXAM")}
                            className="mt-3 inline-flex items-center gap-1.5 bg-[#111827] px-3.5 py-2 text-xs font-medium text-white"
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
                            ? "govtrack-badge-normal bg-[#e2e8f0] text-[#334155]"
                            : countdown.urgency === "urgent"
                            ? "govtrack-badge-urgent bg-[#ef4444] text-white"
                            : countdown.urgency === "warning"
                            ? "govtrack-badge-warning bg-[#2563eb] text-white"
                            : "govtrack-badge-normal bg-[#0ea5e9] text-white";
                          const formattedDuration = formatExamDuration(
                            exam.duration
                          );
                          const metaSummary = [
                            exam.post,
                            formattedDuration,
                            exam.vacancies ? `${exam.vacancies} vacancies` : "",
                          ]
                            .filter(Boolean)
                            .join(" · ");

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
                              className="group flex cursor-pointer flex-col gap-2.5 rounded-xl bg-[#eff6ff] p-3 transition hover:-translate-y-0.5 hover:bg-[#dbeafe] hover:shadow-sm focus:outline-2 focus:outline-[#111827] md:flex-row md:items-center md:justify-between"
                            >
                              <div className="flex min-w-0 flex-1 items-center gap-3">
                                <span className="h-8 w-1 shrink-0 rounded-full bg-[#3b82f6]" />
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2563eb] text-white">
                                  <GraduationCap size={17} />
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-[#111827]">
                                    {exam.institute}
                                  </p>
                                  <p
                                    tabIndex={0}
                                    title={metaSummary}
                                    aria-label={metaSummary}
                                    className="mt-0.5 truncate text-xs text-[#4B5563]"
                                  >
                                    {metaSummary}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center justify-between gap-3 md:shrink-0 md:gap-4">
                                <div className="flex flex-wrap items-center gap-2 md:flex-col md:items-end md:gap-1">
                                  {exam.examDateExact && (
                                    <span
                                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${examBadgeCls}`}
                                    >
                                      {passed ? (
                                        <Check size={12} />
                                      ) : countdown.urgency === "urgent" ? (
                                        <AlertCircle size={12} />
                                      ) : (
                                        <CalendarDays size={12} />
                                      )}
                                      {examBadgeText}
                                    </span>
                                  )}
                                  <span className="text-xs font-medium text-[#374151]">
                                    {formatDisplayDate(
                                      exam.examDateExact,
                                      exam.examDateText
                                    ) || "Exam date TBA"}
                                  </span>
                                </div>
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
        closing={detailClosing}
        onClose={closeDetailGracefully}
        onEdit={openEditModal}
        onMove={handleMoveRecord}
        onArchive={handleArchiveRecord}
        onRestore={handleRestoreRecord}
        onRequestDelete={setDeleteTarget}
        onRevert={handleRevertHistory}
      />

      <QuickCredentialsModal
        key={
          quickCredsTarget
            ? `quick-${quickCredsTarget.record.id}-${quickCredsTarget.focusField}`
            : "quick-closed"
        }
        target={quickCredsTarget}
        onClose={() => setQuickCredsTarget(null)}
        onSaved={(updated) => {
          setBanner({
            tone: "success",
            text: `Updated credentials & link for "${updated.institute} — ${updated.post}".`,
          });
          void loadAllData();
        }}
      />

      <MoveRecordModal
        key={
          moveTarget
            ? `move-${moveTarget.record.id}-${moveTarget.targetCategory}`
            : "move-closed"
        }
        target={moveTarget}
        onClose={() => setMoveTarget(null)}
        onMoved={(updated, targetCategory) => {
          if (detailRecord?.id === updated.id) {
            closeDetailGracefully();
          }
          setBanner({
            tone: "success",
            text: `Moved "${updated.institute} — ${updated.post}" to ${CATEGORY_LABELS[targetCategory]}.`,
          });
          void loadAllData();
        }}
      />

      <GptUpdateModal
        key={gptCheckCategory ?? "gpt-closed"}
        category={gptCheckCategory}
        records={activeRecords}
        onClose={() => setGptCheckCategory(null)}
        onApplied={(updatedCount) => {
          setBanner({
            tone: updatedCount > 0 ? "success" : "info",
            text:
              updatedCount > 0
                ? `Applied ${updatedCount} update${
                    updatedCount === 1 ? "" : "s"
                  } from ChatGPT.`
                : "Applied 0 updates — ChatGPT reported no new changes.",
          });
          if (updatedCount > 0) {
            void loadAllData();
          }
        }}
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

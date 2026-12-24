import fs from "node:fs/promises";
import path from "node:path";
import ExcelJS from "exceljs";
import type { ChangeHistory, RecruitmentRecord } from "@/generated/prisma/client";
import { RecordCategory } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";
import { CATEGORY_LABELS } from "@/lib/validation/record";

export interface ExcelSyncResult {
  synced: boolean;
  pending: boolean;
  error: string | null;
  syncedAt: string | null;
}

export function getWorkbookPath(): string {
  if (process.env.GOVTRACK_EXCEL_PATH) {
    return path.resolve(process.env.GOVTRACK_EXCEL_PATH);
  }
  return path.resolve(process.cwd(), "data", "Recruitment_Tracker.xlsx");
}

function getBackupWorkbookPath(targetPath: string): string {
  return `${targetPath}.previous.bak`;
}

/**
 * Escapes leading formula-triggering characters (=, +, -, @, tab, CR)
 * so user-entered strings are never evaluated as Excel formulas.
 */
function safeText(value: string | null | undefined): string {
  if (!value) return "";
  if (/^[=+\-@\t\r]/.test(value)) {
    return `'${value}`;
  }
  return value;
}

function toExcelDateOrText(
  exactIso: string | null,
  rawText: string | null
): Date | string {
  if (exactIso) {
    const [y, m, d] = exactIso.split("-").map(Number);
    if (y && m && d) {
      return new Date(Date.UTC(y, m - 1, d));
    }
  }
  return safeText(rawText);
}

function toHyperlinkOrEmpty(
  url: string | null
): { text: string; hyperlink: string } | string {
  if (!url) return "";
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return { text: url, hyperlink: url };
    }
  } catch {
    // Fall back to safe text if malformed
  }
  return safeText(url);
}

interface SheetColumnDef {
  header: string;
  key: string;
  width: number;
  isDate?: boolean;
  isUrl?: boolean;
  wrap?: boolean;
}

function applySheetFormatting(
  sheet: ExcelJS.Worksheet,
  columns: SheetColumnDef[]
) {
  sheet.columns = columns.map((c) => ({
    header: c.header,
    key: c.key,
    width: c.width,
  }));

  sheet.views = [{ state: "frozen", ySplit: 1 }];
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: columns.length },
  };

  const headerRow = sheet.getRow(1);
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FF242321" }, size: 11 };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFF2ECE3" },
    };
    cell.alignment = { vertical: "middle", horizontal: "left" };
    cell.border = {
      bottom: { style: "thin", color: { argb: "FFD7CBBD" } },
    };
  });

  columns.forEach((col, idx) => {
    const excelCol = sheet.getColumn(idx + 1);
    if (col.isDate) {
      excelCol.numFmt = "yyyy-mm-dd";
    }
    if (col.wrap) {
      excelCol.alignment = { wrapText: true, vertical: "top" };
    }
  });
}

function styleDataRow(
  row: ExcelJS.Row,
  columns: SheetColumnDef[]
) {
  row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
    const colDef = columns[colNumber - 1];
    if (!colDef) return;
    if (colDef.isUrl && typeof cell.value === "object" && cell.value !== null) {
      cell.font = { color: { argb: "FF1D4ED8" }, underline: true };
    }
    if (colDef.wrap) {
      cell.alignment = { wrapText: true, vertical: "top" };
    } else {
      cell.alignment = { vertical: "top" };
    }
  });
}

function buildCategoryWorkbookRows(
  workbook: ExcelJS.Workbook,
  sheetName: string,
  records: RecruitmentRecord[],
  columns: SheetColumnDef[],
  mapper: (r: RecruitmentRecord) => Record<string, unknown>
) {
  const sheet = workbook.addWorksheet(sheetName);
  applySheetFormatting(sheet, columns);
  for (const rec of records) {
    const row = sheet.addRow(mapper(rec));
    styleDataRow(row, columns);
  }
}

export async function buildRecruitmentWorkbook(): Promise<ExcelJS.Workbook> {
  const [allRecords, history] = await Promise.all([
    prisma.recruitmentRecord.findMany({
      orderBy: [{ updatedAt: "desc" }],
    }),
    prisma.changeHistory.findMany({
      orderBy: [{ createdAt: "desc" }],
    }),
  ]);

  const byCategory = (cat: RecordCategory) =>
    allRecords.filter((r) => !r.isArchived && r.category === cat);

  const archived = allRecords.filter((r) => r.isArchived);

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "GovTrack";
  workbook.created = new Date();
  workbook.modified = new Date();

  // 1. Notification To Come
  buildCategoryWorkbookRows(
    workbook,
    "Notification To Come",
    byCategory(RecordCategory.NOTIFICATION_TO_COME),
    [
      { header: "Record ID", key: "id", width: 26 },
      { header: "Institute", key: "institute", width: 24 },
      { header: "Post", key: "post", width: 28 },
      { header: "Pay Level", key: "payLevel", width: 16 },
      { header: "Notification Number", key: "notificationNumber", width: 24 },
      { header: "Expected Date", key: "expectedDate", width: 18, isDate: true },
      { header: "Notification URL", key: "notificationUrl", width: 32, isUrl: true },
      { header: "Notes", key: "notes", width: 34, wrap: true },
      { header: "Last Updated", key: "updatedAt", width: 16, isDate: true },
    ],
    (r) => ({
      id: r.id,
      institute: safeText(r.institute),
      post: safeText(r.post),
      payLevel: safeText(r.payLevel),
      notificationNumber: safeText(r.notificationNumber),
      expectedDate: toExcelDateOrText(r.expectedDateExact, r.expectedDateText),
      notificationUrl: toHyperlinkOrEmpty(r.notificationUrl),
      notes: safeText(r.notes),
      updatedAt: r.updatedAt,
    })
  );

  // 2. Rejected Posts
  buildCategoryWorkbookRows(
    workbook,
    "Rejected Posts",
    byCategory(RecordCategory.REJECTED_POSTS),
    [
      { header: "Record ID", key: "id", width: 26 },
      { header: "Institute", key: "institute", width: 24 },
      { header: "Post / Exam", key: "post", width: 28 },
      { header: "Notification Number", key: "notificationNumber", width: 24 },
      { header: "Pay Level", key: "payLevel", width: 16 },
      { header: "Vacancies", key: "vacancies", width: 14 },
      { header: "Fees", key: "fees", width: 22 },
      { header: "Start Date", key: "startDate", width: 15, isDate: true },
      { header: "Closing Date", key: "closingDate", width: 15, isDate: true },
      { header: "Syllabus", key: "syllabus", width: 36, wrap: true },
      { header: "Rejection Reason", key: "rejectionReason", width: 36, wrap: true },
      { header: "Notification URL", key: "notificationUrl", width: 32, isUrl: true },
      { header: "Notes", key: "notes", width: 30, wrap: true },
      { header: "Last Updated", key: "updatedAt", width: 16, isDate: true },
    ],
    (r) => ({
      id: r.id,
      institute: safeText(r.institute),
      post: safeText(r.post),
      notificationNumber: safeText(r.notificationNumber),
      payLevel: safeText(r.payLevel),
      vacancies: safeText(r.vacancies),
      fees: safeText(r.fees),
      startDate: toExcelDateOrText(r.startDateExact, r.startDateText),
      closingDate: toExcelDateOrText(r.closingDateExact, r.closingDateText),
      syllabus: safeText(r.syllabus),
      rejectionReason: safeText(r.rejectionReason),
      notificationUrl: toHyperlinkOrEmpty(r.notificationUrl),
      notes: safeText(r.notes),
      updatedAt: r.updatedAt,
    })
  );

  // 3. To Apply
  buildCategoryWorkbookRows(
    workbook,
    "To Apply",
    byCategory(RecordCategory.TO_APPLY),
    [
      { header: "Record ID", key: "id", width: 26 },
      { header: "Institute", key: "institute", width: 24 },
      { header: "Post / Exam", key: "post", width: 28 },
      { header: "Notification Number", key: "notificationNumber", width: 24 },
      { header: "Pay Level", key: "payLevel", width: 16 },
      { header: "Vacancies", key: "vacancies", width: 14 },
      { header: "Fees", key: "fees", width: 22 },
      { header: "Start Date", key: "startDate", width: 15, isDate: true },
      { header: "Closing Date", key: "closingDate", width: 15, isDate: true },
      { header: "Syllabus", key: "syllabus", width: 36, wrap: true },
      { header: "Notification URL", key: "notificationUrl", width: 32, isUrl: true },
      { header: "Application URL", key: "applicationUrl", width: 32, isUrl: true },
      { header: "Notes", key: "notes", width: 30, wrap: true },
      { header: "Last Updated", key: "updatedAt", width: 16, isDate: true },
    ],
    (r) => ({
      id: r.id,
      institute: safeText(r.institute),
      post: safeText(r.post),
      notificationNumber: safeText(r.notificationNumber),
      payLevel: safeText(r.payLevel),
      vacancies: safeText(r.vacancies),
      fees: safeText(r.fees),
      startDate: toExcelDateOrText(r.startDateExact, r.startDateText),
      closingDate: toExcelDateOrText(r.closingDateExact, r.closingDateText),
      syllabus: safeText(r.syllabus),
      notificationUrl: toHyperlinkOrEmpty(r.notificationUrl),
      applicationUrl: toHyperlinkOrEmpty(r.applicationUrl),
      notes: safeText(r.notes),
      updatedAt: r.updatedAt,
    })
  );

  // 4. Upcoming Exam
  buildCategoryWorkbookRows(
    workbook,
    "Upcoming Exam",
    byCategory(RecordCategory.UPCOMING_EXAM),
    [
      { header: "Record ID", key: "id", width: 26 },
      { header: "Institute", key: "institute", width: 24 },
      { header: "Post / Exam", key: "post", width: 28 },
      { header: "Pay Level", key: "payLevel", width: 16 },
      { header: "Vacancies", key: "vacancies", width: 14 },
      { header: "Exam Date", key: "examDate", width: 16, isDate: true },
      { header: "Duration", key: "duration", width: 16 },
      { header: "Notification Number", key: "notificationNumber", width: 24 },
      { header: "Syllabus", key: "syllabus", width: 36, wrap: true },
      { header: "Notification URL", key: "notificationUrl", width: 32, isUrl: true },
      { header: "Notes", key: "notes", width: 30, wrap: true },
      { header: "Last Updated", key: "updatedAt", width: 16, isDate: true },
    ],
    (r) => ({
      id: r.id,
      institute: safeText(r.institute),
      post: safeText(r.post),
      payLevel: safeText(r.payLevel),
      vacancies: safeText(r.vacancies),
      examDate: toExcelDateOrText(r.examDateExact, r.examDateText),
      duration: safeText(r.duration),
      notificationNumber: safeText(r.notificationNumber),
      syllabus: safeText(r.syllabus),
      notificationUrl: toHyperlinkOrEmpty(r.notificationUrl),
      notes: safeText(r.notes),
      updatedAt: r.updatedAt,
    })
  );

  // 5. Waiting for Results
  buildCategoryWorkbookRows(
    workbook,
    "Waiting for Results",
    byCategory(RecordCategory.WAITING_FOR_RESULTS),
    [
      { header: "Record ID", key: "id", width: 26 },
      { header: "Institute", key: "institute", width: 24 },
      { header: "Post / Exam", key: "post", width: 28 },
      { header: "Pay Level", key: "payLevel", width: 16 },
      { header: "Notification Number", key: "notificationNumber", width: 24 },
      { header: "Expected Timeline", key: "expectedTimeline", width: 20, isDate: true },
      { header: "Next Stage After Result", key: "nextStage", width: 28 },
      { header: "Notification URL", key: "notificationUrl", width: 32, isUrl: true },
      { header: "Notes", key: "notes", width: 30, wrap: true },
      { header: "Last Updated", key: "updatedAt", width: 16, isDate: true },
    ],
    (r) => ({
      id: r.id,
      institute: safeText(r.institute),
      post: safeText(r.post),
      payLevel: safeText(r.payLevel),
      notificationNumber: safeText(r.notificationNumber),
      expectedTimeline: toExcelDateOrText(r.expectedDateExact, r.expectedDateText),
      nextStage: safeText(r.nextStage),
      notificationUrl: toHyperlinkOrEmpty(r.notificationUrl),
      notes: safeText(r.notes),
      updatedAt: r.updatedAt,
    })
  );

  // 6. Declared Results
  buildCategoryWorkbookRows(
    workbook,
    "Declared Results",
    byCategory(RecordCategory.DECLARED_RESULTS),
    [
      { header: "Record ID", key: "id", width: 26 },
      { header: "Institute", key: "institute", width: 24 },
      { header: "Post / Exam", key: "post", width: 28 },
      { header: "Pay Level", key: "payLevel", width: 16 },
      { header: "Result Date", key: "resultDate", width: 16, isDate: true },
      { header: "Result", key: "result", width: 40, wrap: true },
      { header: "Notification Number", key: "notificationNumber", width: 24 },
      { header: "Notification URL", key: "notificationUrl", width: 32, isUrl: true },
      { header: "Notes", key: "notes", width: 30, wrap: true },
      { header: "Last Updated", key: "updatedAt", width: 16, isDate: true },
    ],
    (r) => ({
      id: r.id,
      institute: safeText(r.institute),
      post: safeText(r.post),
      payLevel: safeText(r.payLevel),
      resultDate: toExcelDateOrText(r.resultDateExact, r.resultDateText),
      result: safeText(r.result),
      notificationNumber: safeText(r.notificationNumber),
      notificationUrl: toHyperlinkOrEmpty(r.notificationUrl),
      notes: safeText(r.notes),
      updatedAt: r.updatedAt,
    })
  );

  // 7. Archive
  buildCategoryWorkbookRows(
    workbook,
    "Archive",
    archived,
    [
      { header: "Record ID", key: "id", width: 26 },
      { header: "Original Category", key: "originalCategory", width: 22 },
      { header: "Institute", key: "institute", width: 24 },
      { header: "Post / Exam", key: "post", width: 28 },
      { header: "Notification Number", key: "notificationNumber", width: 24 },
      { header: "Archived At", key: "archivedAt", width: 16, isDate: true },
      { header: "Notes", key: "notes", width: 34, wrap: true },
    ],
    (r) => ({
      id: r.id,
      originalCategory: r.originalCategory
        ? CATEGORY_LABELS[r.originalCategory]
        : CATEGORY_LABELS[r.category],
      institute: safeText(r.institute),
      post: safeText(r.post),
      notificationNumber: safeText(r.notificationNumber),
      archivedAt: r.archivedAt ?? "",
      notes: safeText(r.notes),
    })
  );

  // 8. Change History
  const histCols: SheetColumnDef[] = [
    { header: "Timestamp", key: "createdAt", width: 22, isDate: true },
    { header: "Operation", key: "operation", width: 18 },
    { header: "Record ID", key: "recordId", width: 26 },
    { header: "Record", key: "recordLabel", width: 32 },
    { header: "Summary", key: "summary", width: 48, wrap: true },
  ];
  const histSheet = workbook.addWorksheet("Change History");
  applySheetFormatting(histSheet, histCols);
  for (const h of history as ChangeHistory[]) {
    const row = histSheet.addRow({
      createdAt: h.createdAt,
      operation: h.operation,
      recordId: h.recordId,
      recordLabel: safeText(h.recordLabel),
      summary: safeText(h.summary),
    });
    styleDataRow(row, histCols);
  }

  return workbook;
}

// In-process mutex to prevent concurrent workbook writes
let syncInFlight: Promise<ExcelSyncResult> = Promise.resolve({
  synced: true,
  pending: false,
  error: null,
  syncedAt: null,
});

async function performExcelSync(): Promise<ExcelSyncResult> {
  const targetPath = getWorkbookPath();
  const dir = path.dirname(targetPath);
  const tmpPath = path.join(
    dir,
    `.tmp_Recruitment_Tracker_${process.pid}_${Date.now()}.xlsx`
  );
  const backupPath = getBackupWorkbookPath(targetPath);

  try {
    await fs.mkdir(dir, { recursive: true });
    const workbook = await buildRecruitmentWorkbook();
    await workbook.xlsx.writeFile(tmpPath);

    // Keep recoverable previous workbook if one exists
    try {
      await fs.access(targetPath);
      await fs.copyFile(targetPath, backupPath);
    } catch {
      // No existing workbook yet
    }

    await fs.rename(tmpPath, targetPath);

    const now = new Date();
    await prisma.appState.upsert({
      where: { id: "singleton" },
      create: {
        id: "singleton",
        excelPendingSync: false,
        excelLastSyncedAt: now,
        excelLastError: null,
      },
      update: {
        excelPendingSync: false,
        excelLastSyncedAt: now,
        excelLastError: null,
      },
    });

    return {
      synced: true,
      pending: false,
      error: null,
      syncedAt: now.toISOString(),
    };
  } catch (err) {
    // Clean up temporary file if write/rename failed
    await fs.unlink(tmpPath).catch(() => {});

    const errCode = (err as NodeJS.ErrnoException)?.code;
    const isLocked =
      errCode === "EBUSY" || errCode === "EPERM" || errCode === "EACCES";
    const message = isLocked
      ? "Recruitment_Tracker.xlsx appears to be open or locked. Close Excel and click Retry Sync."
      : err instanceof Error
      ? err.message
      : "Failed to synchronize Excel workbook.";

    await prisma.appState
      .upsert({
        where: { id: "singleton" },
        create: {
          id: "singleton",
          excelPendingSync: true,
          excelLastError: message,
        },
        update: {
          excelPendingSync: true,
          excelLastError: message,
        },
      })
      .catch(() => {});

    return {
      synced: false,
      pending: true,
      error: message,
      syncedAt: null,
    };
  }
}

/**
 * Serializes Excel workbook synchronization so concurrent mutations never collide.
 * Never throws: DB mutations must never be rolled back due to Excel write errors.
 */
export function syncExcelWorkbook(): Promise<ExcelSyncResult> {
  const next = syncInFlight.then(() => performExcelSync());
  syncInFlight = next.catch(() => ({
    synced: false,
    pending: true,
    error: "Unexpected Excel sync error",
    syncedAt: null,
  }));
  return next;
}

export async function getExcelSyncStatus() {
  const state = await prisma.appState.findUnique({
    where: { id: "singleton" },
  });
  let fileExists = false;
  try {
    await fs.access(getWorkbookPath());
    fileExists = true;
  } catch {
    fileExists = false;
  }

  return {
    pending: state?.excelPendingSync ?? false,
    lastSyncedAt: state?.excelLastSyncedAt?.toISOString() ?? null,
    lastError: state?.excelLastError ?? null,
    fileExists,
  };
}

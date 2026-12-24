import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/db";

const MAX_WEEKLY_BACKUPS = 30;
const SQLITE_HEADER = "SQLite format 3\0";
const SAFE_BACKUP_NAME_RE = /^govtrack-(weekly|manual)-[\dT_-]+\.db$/;

export interface BackupMetadata {
  filename: string;
  kind: "weekly" | "manual";
  period: string;
  createdAt: string;
  sizeBytes: number;
  sha256: string;
  recordCount: number;
  historyCount: number;
  integrityCheck: string;
}

export interface BackupStatusResponse {
  latestFridayPeriod: string;
  lastBackupPeriod: string | null;
  lastBackupAt: string | null;
  lastBackupError: string | null;
  backups: BackupMetadata[];
}

export function getDbFilePath(): string {
  if (process.env.GOVTRACK_DB_PATH) {
    return path.resolve(process.env.GOVTRACK_DB_PATH);
  }
  return path.resolve(process.cwd(), "data", "govtrack.db");
}

export function getBackupsDir(): string {
  if (process.env.GOVTRACK_BACKUPS_DIR) {
    return path.resolve(process.env.GOVTRACK_BACKUPS_DIR);
  }
  return path.resolve(process.cwd(), "backups");
}

/**
 * Returns the YYYY-MM-DD string of the most recent Friday on or before `date`.
 * Used to identify each weekly Friday backup period without repeating backups
 * for the same week, while catching missed Friday backups on next startup.
 */
export function getLatestFridayPeriod(date = new Date()): string {
  const local = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = local.getDay(); // 0 = Sun, 5 = Fri, 6 = Sat
  const daysSinceFriday = (day - 5 + 7) % 7;
  local.setDate(local.getDate() - daysSinceFriday);
  const y = local.getFullYear();
  const m = String(local.getMonth() + 1).padStart(2, "0");
  const d = String(local.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatTimestampForFilename(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  const ss = String(date.getSeconds()).padStart(2, "0");
  return `${y}-${m}-${d}_${hh}-${mm}-${ss}`;
}

async function computeSha256(filePath: string): Promise<string> {
  const buf = await fs.readFile(filePath);
  return crypto.createHash("sha256").update(buf).digest("hex");
}

async function verifySqliteFileHeader(filePath: string): Promise<boolean> {
  const handle = await fs.open(filePath, "r");
  try {
    const buf = Buffer.alloc(16);
    const { bytesRead } = await handle.read(buf, 0, 16, 0);
    if (bytesRead < 16) return false;
    return buf.toString("utf8", 0, 16) === SQLITE_HEADER;
  } finally {
    await handle.close();
  }
}

async function runIntegrityCheck(): Promise<string> {
  const rows = await prisma.$queryRawUnsafe<Array<{ integrity_check: string }>>(
    "PRAGMA integrity_check;"
  );
  return rows[0]?.integrity_check ?? "unknown";
}

async function pruneOldWeeklyBackups(backupsDir: string): Promise<void> {
  const entries = await fs.readdir(/*turbopackIgnore: true*/ backupsDir);
  const weeklyDbs = entries
    .filter((name) => name.startsWith("govtrack-weekly-") && name.endsWith(".db"))
    .sort()
    .reverse();

  if (weeklyDbs.length <= MAX_WEEKLY_BACKUPS) return;

  const toDelete = weeklyDbs.slice(MAX_WEEKLY_BACKUPS);
  for (const dbName of toDelete) {
    const metaName = dbName.replace(/\.db$/, ".meta.json");
    await fs.unlink(path.join(backupsDir, dbName)).catch(() => {});
    await fs.unlink(path.join(backupsDir, metaName)).catch(() => {});
  }
}

let backupInFlight: Promise<unknown> = Promise.resolve();

async function performBackup(
  kind: "weekly" | "manual",
  period: string
): Promise<BackupMetadata> {
  const backupsDir = getBackupsDir();
  await fs.mkdir(backupsDir, { recursive: true });

  const stamp = formatTimestampForFilename();
  const filename = `govtrack-${kind}-${stamp}.db`;
  const tmpPath = path.join(backupsDir, `.tmp_${filename}.${process.pid}`);
  const finalPath = path.join(backupsDir, filename);
  const metaPath = path.join(backupsDir, filename.replace(/\.db$/, ".meta.json"));

  try {
    const integrity = await runIntegrityCheck();
    if (integrity.toLowerCase() !== "ok") {
      throw new Error(`SQLite integrity check failed: ${integrity}`);
    }

    const escapedTmp = tmpPath.replace(/'/g, "''");
    await prisma.$executeRawUnsafe(`VACUUM INTO '${escapedTmp}';`);

    const headerOk = await verifySqliteFileHeader(tmpPath);
    if (!headerOk) {
      throw new Error("Generated backup file failed SQLite header verification.");
    }

    await fs.rename(tmpPath, finalPath);

    const [stat, sha256, recordCount, historyCount] = await Promise.all([
      fs.stat(finalPath),
      computeSha256(finalPath),
      prisma.recruitmentRecord.count(),
      prisma.changeHistory.count(),
    ]);

    const metadata: BackupMetadata = {
      filename,
      kind,
      period,
      createdAt: new Date().toISOString(),
      sizeBytes: stat.size,
      sha256,
      recordCount,
      historyCount,
      integrityCheck: integrity,
    };

    await fs.writeFile(metaPath, JSON.stringify(metadata, null, 2), "utf8");

    if (kind === "weekly") {
      await pruneOldWeeklyBackups(backupsDir);
    }

    await prisma.appState.upsert({
      where: { id: "singleton" },
      create: {
        id: "singleton",
        lastBackupPeriod: kind === "weekly" ? period : null,
        lastBackupAt: new Date(),
        lastBackupError: null,
      },
      update: {
        ...(kind === "weekly" ? { lastBackupPeriod: period } : {}),
        lastBackupAt: new Date(),
        lastBackupError: null,
      },
    });

    return metadata;
  } catch (err) {
    await fs.unlink(tmpPath).catch(() => {});
    const message =
      err instanceof Error ? err.message : "Failed to create SQLite backup.";

    await prisma.appState
      .upsert({
        where: { id: "singleton" },
        create: {
          id: "singleton",
          lastBackupError: message,
        },
        update: {
          lastBackupError: message,
        },
      })
      .catch(() => {});

    throw new Error(message);
  }
}

export function createBackup(
  kind: "weekly" | "manual" = "manual"
): Promise<BackupMetadata> {
  const period = getLatestFridayPeriod();
  const next = backupInFlight.then(() => performBackup(kind, period));
  backupInFlight = next.catch(() => {});
  return next;
}

/**
 * Checks whether a weekly backup for the latest Friday period exists.
 * If missed (e.g., app was closed on Friday), creates it now.
 */
export async function checkAndRunScheduledBackup(): Promise<{
  ran: boolean;
  period: string;
  backup: BackupMetadata | null;
  error: string | null;
}> {
  const period = getLatestFridayPeriod();
  try {
    const state = await prisma.appState.findUnique({
      where: { id: "singleton" },
    });

    if (state?.lastBackupPeriod === period) {
      return { ran: false, period, backup: null, error: null };
    }

    // Also check metadata files on disk to avoid duplicate weekly backups
    const existing = await listBackups();
    const alreadyBackedUp = existing.some(
      (b) => b.kind === "weekly" && b.period === period
    );
    if (alreadyBackedUp) {
      await prisma.appState.upsert({
        where: { id: "singleton" },
        create: { id: "singleton", lastBackupPeriod: period },
        update: { lastBackupPeriod: period },
      });
      return { ran: false, period, backup: null, error: null };
    }

    const backup = await createBackup("weekly");
    return { ran: true, period, backup, error: null };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Scheduled backup check failed.";
    return { ran: false, period, backup: null, error: message };
  }
}

export async function listBackups(): Promise<BackupMetadata[]> {
  const backupsDir = getBackupsDir();
  try {
    await fs.access(backupsDir);
  } catch {
    return [];
  }

  const entries = await fs.readdir(/*turbopackIgnore: true*/ backupsDir);
  const dbFiles = entries
    .filter((name) => SAFE_BACKUP_NAME_RE.test(name))
    .sort()
    .reverse();

  const results: BackupMetadata[] = [];
  for (const filename of dbFiles) {
    const metaPath = path.join(
      /*turbopackIgnore: true*/ backupsDir,
      filename.replace(/\.db$/, ".meta.json")
    );
    try {
      const raw = await fs.readFile(/*turbopackIgnore: true*/ metaPath, "utf8");
      results.push(JSON.parse(raw) as BackupMetadata);
    } catch {
      const stat = await fs.stat(/*turbopackIgnore: true*/ path.join(backupsDir, filename));
      results.push({
        filename,
        kind: filename.startsWith("govtrack-weekly-") ? "weekly" : "manual",
        period: "unknown",
        createdAt: stat.mtime.toISOString(),
        sizeBytes: stat.size,
        sha256: "",
        recordCount: 0,
        historyCount: 0,
        integrityCheck: "unverified",
      });
    }
  }

  return results;
}

export async function getBackupStatus(): Promise<BackupStatusResponse> {
  const [state, backups] = await Promise.all([
    prisma.appState.findUnique({ where: { id: "singleton" } }),
    listBackups(),
  ]);

  return {
    latestFridayPeriod: getLatestFridayPeriod(),
    lastBackupPeriod: state?.lastBackupPeriod ?? null,
    lastBackupAt: state?.lastBackupAt?.toISOString() ?? null,
    lastBackupError: state?.lastBackupError ?? null,
    backups,
  };
}

/**
 * Restores a verified backup into `targetDbPath` (defaults to live DB).
 * Always creates a safety pre-restore snapshot before replacing the target.
 */
export async function restoreBackup(
  filename: string,
  targetDbPath = getDbFilePath()
): Promise<{ restoredFrom: string; safetySnapshot: string | null }> {
  if (!SAFE_BACKUP_NAME_RE.test(filename)) {
    throw new Error("Invalid backup filename.");
  }

  const backupsDir = getBackupsDir();
  const backupPath = path.join(/*turbopackIgnore: true*/ backupsDir, filename);
  const metaPath = path.join(/*turbopackIgnore: true*/ backupsDir, filename.replace(/\.db$/, ".meta.json"));

  const headerOk = await verifySqliteFileHeader(backupPath);
  if (!headerOk) {
    throw new Error("Selected backup is not a valid SQLite database file.");
  }

  // Verify SHA-256 checksum if metadata exists
  try {
    const rawMeta = await fs.readFile(/*turbopackIgnore: true*/ metaPath, "utf8");
    const meta = JSON.parse(rawMeta) as BackupMetadata;
    if (meta.sha256) {
      const actualHash = await computeSha256(backupPath);
      if (actualHash !== meta.sha256) {
        throw new Error(
          "Backup integrity mismatch: SHA-256 checksum does not match metadata."
        );
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes("checksum")) {
      throw err;
    }
  }

  const targetDir = path.dirname(targetDbPath);
  await fs.mkdir(targetDir, { recursive: true });

  let safetySnapshot: string | null = null;
  try {
    await fs.access(targetDbPath);
    const snapName = `${path.basename(
      targetDbPath,
      ".db"
    )}.pre-restore.${formatTimestampForFilename()}.db`;
    const snapPath = path.join(targetDir, snapName);
    await fs.copyFile(targetDbPath, snapPath);
    safetySnapshot = snapPath;
  } catch {
    // Target DB did not exist yet
  }

  const isLiveDb =
    path.resolve(/*turbopackIgnore: true*/ targetDbPath) === path.resolve(/*turbopackIgnore: true*/ getDbFilePath());
  if (isLiveDb) {
    await prisma.$disconnect();
  }

  const tmpRestore = `${targetDbPath}.restore.tmp.${process.pid}`;
  try {
    await fs.copyFile(backupPath, tmpRestore);
    await fs.rename(tmpRestore, targetDbPath);
  } catch (err) {
    await fs.unlink(tmpRestore).catch(() => {});
    throw err;
  } finally {
    if (isLiveDb) {
      await prisma.$connect().catch(() => {});
    }
  }

  return { restoredFrom: filename, safetySnapshot };
}

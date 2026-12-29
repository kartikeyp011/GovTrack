import fs from "node:fs/promises";
import path from "node:path";

export const JOBS_BASE_DIR =
  process.env.GOVTRACK_JOBS_DIR?.trim() || "K:\\Job\\Govt";

export const APPLICATION_FORM_FILENAME = "Application Form.pdf";
export const PAYMENT_RECEIPT_FILENAME = "Payment Receipt.pdf";
export const OTHERS_FOLDER_NAME = "Others";

export type DocumentStatus =
  | "missing_both"
  | "missing_form"
  | "missing_receipt"
  | "complete";

export interface FolderDocumentInspection {
  folderPath: string;
  folderName: string;
  folderExists: boolean;
  hasApplicationForm: boolean;
  hasPaymentReceipt: boolean;
  isDirectApply: boolean;
  isFree: boolean;
  receiptRequired: boolean;
  docStatus: DocumentStatus;
  othersCount: number;
  extraRootFiles: string[];
}

function sanitizeSegment(raw: string): string {
  return raw
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, " ")
    .replace(/\.+$/g, "")
    .trim();
}

export function buildStandardFolderName(
  institute: string,
  post: string
): string {
  const cleanInst = sanitizeSegment(institute);
  const cleanPost = sanitizeSegment(post);

  if (!cleanPost || cleanInst.toLowerCase() === cleanPost.toLowerCase()) {
    return cleanInst || "Unnamed Job";
  }
  if (!cleanInst) {
    return cleanPost;
  }
  return `${cleanInst} - ${cleanPost}`;
}

export function isFreeFee(fees: string | null | undefined): boolean {
  if (!fees) return false;
  const trimmed = fees.trim().toLowerCase();
  if (!trimmed) return false;
  if (
    trimmed === "0" ||
    trimmed === "free" ||
    trimmed === "nil" ||
    trimmed === "none" ||
    trimmed === "na" ||
    trimmed === "n/a" ||
    trimmed === "no fee"
  ) {
    return true;
  }
  if (/^(free|nil)\b/i.test(trimmed)) return true;
  if (/^(₹|rs\.?|inr)\s*0(\.0+)?$/i.test(trimmed)) return true;
  return false;
}

export function resolveRecordFolderPath(record: {
  institute: string;
  post: string;
  folderPath?: string | null;
}): string {
  const saved = record.folderPath?.trim();
  if (saved) return saved;
  return path.join(
    JOBS_BASE_DIR,
    buildStandardFolderName(record.institute, record.post)
  );
}

export async function ensureRecordFolder(record: {
  institute: string;
  post: string;
  folderPath?: string | null;
}): Promise<string> {
  const targetPath = resolveRecordFolderPath(record);
  await fs.mkdir(targetPath, { recursive: true });
  return targetPath;
}

export async function inspectFolderDocuments(
  folderPath: string,
  fees: string | null | undefined,
  isDirectApply = false
): Promise<FolderDocumentInspection> {
  const free = isFreeFee(fees);
  const receiptRequired = !free;
  const formRequired = !isDirectApply;
  const folderName = path.basename(folderPath);

  let folderExists = false;
  let hasApplicationForm = false;
  let hasPaymentReceipt = false;
  let othersCount = 0;
  const extraRootFiles: string[] = [];

  try {
    const entries = await fs.readdir(folderPath, { withFileTypes: true });
    folderExists = true;

    for (const entry of entries) {
      const lower = entry.name.toLowerCase();
      if (lower === APPLICATION_FORM_FILENAME.toLowerCase() && entry.isFile()) {
        hasApplicationForm = true;
      } else if (
        lower === PAYMENT_RECEIPT_FILENAME.toLowerCase() &&
        entry.isFile()
      ) {
        hasPaymentReceipt = true;
      } else if (
        lower === OTHERS_FOLDER_NAME.toLowerCase() &&
        entry.isDirectory()
      ) {
        try {
          const otherEntries = await fs.readdir(
            path.join(folderPath, entry.name)
          );
          othersCount = otherEntries.length;
        } catch {
          othersCount = 0;
        }
      } else {
        extraRootFiles.push(entry.name);
      }
    }
  } catch {
    folderExists = false;
  }

  const missingForm = formRequired && !hasApplicationForm;
  const missingReceipt = receiptRequired && !hasPaymentReceipt;

  let docStatus: DocumentStatus = "complete";
  if (missingForm && missingReceipt) {
    docStatus = "missing_both";
  } else if (missingForm) {
    docStatus = "missing_form";
  } else if (missingReceipt) {
    docStatus = "missing_receipt";
  }

  return {
    folderPath,
    folderName,
    folderExists,
    hasApplicationForm,
    hasPaymentReceipt,
    isDirectApply,
    isFree: free,
    receiptRequired,
    docStatus,
    othersCount,
    extraRootFiles,
  };
}

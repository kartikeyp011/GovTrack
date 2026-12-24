import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { toErrorResponse, ValidationError } from "@/lib/errors";
import {
  checkAndRunScheduledBackup,
  createBackup,
  getBackupStatus,
  restoreBackup,
} from "@/lib/backup/manager";
import { syncExcelWorkbook } from "@/lib/excel/workbook";

const backupActionSchema = z.object({
  action: z.enum(["check", "create", "restore"]),
  filename: z.string().optional(),
});

export async function GET() {
  try {
    const status = await getBackupStatus();
    return NextResponse.json(status);
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = backupActionSchema.parse(body);

    if (parsed.action === "check") {
      const result = await checkAndRunScheduledBackup();
      const status = await getBackupStatus();
      return NextResponse.json({ ...result, status });
    }

    if (parsed.action === "create") {
      const backup = await createBackup("manual");
      const status = await getBackupStatus();
      return NextResponse.json({ backup, status }, { status: 201 });
    }

    if (parsed.action === "restore") {
      if (!parsed.filename) {
        throw new ValidationError("Backup filename is required for restore.");
      }
      const restoreResult = await restoreBackup(parsed.filename);
      const excelSync = await syncExcelWorkbook();
      const status = await getBackupStatus();
      return NextResponse.json({ ...restoreResult, excelSync, status });
    }

    throw new ValidationError("Unsupported backup action.");
  } catch (error) {
    return toErrorResponse(error);
  }
}

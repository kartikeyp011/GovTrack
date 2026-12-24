import fs from "node:fs/promises";
import { NextResponse } from "next/server";
import { toErrorResponse } from "@/lib/errors";
import { getWorkbookPath, syncExcelWorkbook } from "@/lib/excel/workbook";

export async function GET() {
  try {
    const syncResult = await syncExcelWorkbook();
    const filePath = getWorkbookPath();

    // If sync failed because file is locked, try streaming the last valid workbook if it exists
    const buffer = await fs.readFile(filePath);
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition":
          'attachment; filename="Recruitment_Tracker.xlsx"',
        "X-Excel-Synced": String(syncResult.synced),
      },
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}

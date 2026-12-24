import { NextResponse } from "next/server";
import { toErrorResponse } from "@/lib/errors";
import { syncExcelWorkbook } from "@/lib/excel/workbook";
import { getSeedStatus, importInitialRecords } from "@/lib/seed/initial-records";

export async function GET() {
  try {
    const status = await getSeedStatus();
    return NextResponse.json(status);
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function POST() {
  try {
    const result = await importInitialRecords();
    const excelSync = await syncExcelWorkbook();
    const status = await getSeedStatus();
    return NextResponse.json({ ...result, excelSync, status });
  } catch (error) {
    return toErrorResponse(error);
  }
}

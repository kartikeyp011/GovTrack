import { NextResponse } from "next/server";
import { toErrorResponse } from "@/lib/errors";
import { getExcelSyncStatus, syncExcelWorkbook } from "@/lib/excel/workbook";

export async function GET() {
  try {
    const status = await getExcelSyncStatus();
    return NextResponse.json(status);
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function POST() {
  try {
    const result = await syncExcelWorkbook();
    const status = result.synced ? 200 : 423;
    return NextResponse.json(result, { status });
  } catch (error) {
    return toErrorResponse(error);
  }
}

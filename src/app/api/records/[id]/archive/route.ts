import { NextRequest, NextResponse } from "next/server";
import { toErrorResponse } from "@/lib/errors";
import { archiveRecord } from "@/lib/services/records";
import { syncExcelWorkbook } from "@/lib/excel/workbook";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const record = await archiveRecord(id);
    const excelSync = await syncExcelWorkbook();
    return NextResponse.json({ record, excelSync });
  } catch (error) {
    return toErrorResponse(error);
  }
}

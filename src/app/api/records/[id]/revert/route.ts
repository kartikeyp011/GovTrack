import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { toErrorResponse } from "@/lib/errors";
import { revertChangeHistoryEntry } from "@/lib/services/records";
import { syncExcelWorkbook } from "@/lib/excel/workbook";

const revertBodySchema = z.object({
  historyId: z.string().trim().min(1, "historyId is required"),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const { historyId } = revertBodySchema.parse(body);
    const record = await revertChangeHistoryEntry(id, historyId);
    const excelSync = await syncExcelWorkbook();
    return NextResponse.json({ record, excelSync });
  } catch (error) {
    return toErrorResponse(error);
  }
}

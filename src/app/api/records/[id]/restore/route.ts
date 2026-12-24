import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { toErrorResponse } from "@/lib/errors";
import { restoreRecord } from "@/lib/services/records";
import { recordCategorySchema } from "@/lib/validation/record";
import { syncExcelWorkbook } from "@/lib/excel/workbook";

const restoreRequestSchema = z
  .object({
    category: recordCategorySchema.optional(),
  })
  .optional();

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    let targetCategory = undefined;

    const text = await request.text();
    if (text.trim()) {
      const parsed = restoreRequestSchema.parse(JSON.parse(text));
      targetCategory = parsed?.category;
    }

    const record = await restoreRecord(id, targetCategory);
    const excelSync = await syncExcelWorkbook();
    return NextResponse.json({ record, excelSync });
  } catch (error) {
    return toErrorResponse(error);
  }
}

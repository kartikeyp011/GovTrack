import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { toErrorResponse } from "@/lib/errors";
import { moveRecordCategory } from "@/lib/services/records";
import { recordCategorySchema } from "@/lib/validation/record";
import { syncExcelWorkbook } from "@/lib/excel/workbook";

const moveRequestSchema = z.object({
  category: recordCategorySchema,
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const { category } = moveRequestSchema.parse(body);

    const record = await moveRecordCategory(id, category);
    const excelSync = await syncExcelWorkbook();
    return NextResponse.json({ record, excelSync });
  } catch (error) {
    return toErrorResponse(error);
  }
}

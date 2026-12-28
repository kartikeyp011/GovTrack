import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { toErrorResponse } from "@/lib/errors";
import { updateRecord } from "@/lib/services/records";
import { updateRecordInputSchema } from "@/lib/validation/record";
import { syncExcelWorkbook } from "@/lib/excel/workbook";

const bulkItemSchema = updateRecordInputSchema.extend({
  id: z.string().trim().min(1, "Record id is required"),
});

const bulkUpdateBodySchema = z.object({
  updates: z.array(bulkItemSchema).min(1, "At least one update is required").max(100),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { updates } = bulkUpdateBodySchema.parse(body);

    const updatedRecords = [];
    const errors: Array<{ id: string; error: string }> = [];

    for (const item of updates) {
      const { id, ...patch } = item;
      try {
        const updated = await updateRecord(id, patch, {
          confirmDuplicate: true,
        });
        updatedRecords.push(updated);
      } catch (err) {
        errors.push({
          id,
          error: err instanceof Error ? err.message : "Failed to update record",
        });
      }
    }

    const excelSync =
      updatedRecords.length > 0 ? await syncExcelWorkbook() : null;

    return NextResponse.json({
      updatedCount: updatedRecords.length,
      updatedRecords,
      errors,
      excelSync,
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}

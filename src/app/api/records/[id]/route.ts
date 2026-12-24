import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { toErrorResponse } from "@/lib/errors";
import {
  deleteRecordPermanently,
  getRecordById,
  updateRecord,
} from "@/lib/services/records";
import { updateRecordInputSchema } from "@/lib/validation/record";
import { syncExcelWorkbook } from "@/lib/excel/workbook";

const updateRequestSchema = updateRecordInputSchema.extend({
  confirmDuplicate: z.boolean().optional(),
});

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const data = await getRecordById(id);
    return NextResponse.json(data);
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateRequestSchema.parse(body);
    const { confirmDuplicate, ...updateInput } = parsed;

    const record = await updateRecord(id, updateInput, { confirmDuplicate });
    const excelSync = await syncExcelWorkbook();
    return NextResponse.json({ record, excelSync });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const result = await deleteRecordPermanently(id);
    const excelSync = await syncExcelWorkbook();
    return NextResponse.json({ ...result, excelSync });
  } catch (error) {
    return toErrorResponse(error);
  }
}

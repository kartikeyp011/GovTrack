import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { toErrorResponse } from "@/lib/errors";
import { moveRecordCategory } from "@/lib/services/records";
import { recordCategorySchema } from "@/lib/validation/record";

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
    return NextResponse.json({ record });
  } catch (error) {
    return toErrorResponse(error);
  }
}

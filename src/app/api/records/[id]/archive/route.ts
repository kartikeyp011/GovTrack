import { NextRequest, NextResponse } from "next/server";
import { toErrorResponse } from "@/lib/errors";
import { archiveRecord } from "@/lib/services/records";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const record = await archiveRecord(id);
    return NextResponse.json({ record });
  } catch (error) {
    return toErrorResponse(error);
  }
}

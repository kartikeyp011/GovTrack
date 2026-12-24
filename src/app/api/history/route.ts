import { NextRequest, NextResponse } from "next/server";
import { toErrorResponse } from "@/lib/errors";
import { listChangeHistory } from "@/lib/services/history";

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const recordId = params.get("recordId") ?? undefined;
    const limitParam = params.get("limit");
    const limit = limitParam ? Number(limitParam) : undefined;

    const history = await listChangeHistory({
      recordId,
      limit: Number.isFinite(limit) ? limit : undefined,
    });

    return NextResponse.json({ history });
  } catch (error) {
    return toErrorResponse(error);
  }
}

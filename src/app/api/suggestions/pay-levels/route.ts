import { NextResponse } from "next/server";
import { toErrorResponse } from "@/lib/errors";
import { getPayLevelSuggestions } from "@/lib/services/records";

export async function GET() {
  try {
    const suggestions = await getPayLevelSuggestions();
    return NextResponse.json({ suggestions });
  } catch (error) {
    return toErrorResponse(error);
  }
}

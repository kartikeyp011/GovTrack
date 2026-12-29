import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { toErrorResponse, ValidationError } from "@/lib/errors";
import {
  createRecord,
  listRecords,
  type SortField,
  type SortOrder,
} from "@/lib/services/records";
import {
  createRecordInputSchema,
  recordCategorySchema,
} from "@/lib/validation/record";
import { syncExcelWorkbook } from "@/lib/excel/workbook";
import { ensureRecordFolder } from "@/lib/folders";
import { prisma } from "@/lib/db";
import { RecordCategory } from "@/generated/prisma/enums";

const SORT_FIELDS = new Set<SortField>([
  "updatedAt",
  "createdAt",
  "institute",
  "closingDateExact",
  "examDateExact",
]);

const createRequestSchema = createRecordInputSchema.extend({
  confirmDuplicate: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const categoryParam = params.get("category");
    const archivedParam = params.get("archived");
    const searchParam = params.get("search") ?? undefined;
    const sortByParam = params.get("sortBy") ?? "updatedAt";
    const sortOrderParam = params.get("sortOrder") ?? "desc";

    const category = categoryParam
      ? recordCategorySchema.parse(categoryParam)
      : undefined;

    const archived = archivedParam === "true";

    if (!SORT_FIELDS.has(sortByParam as SortField)) {
      throw new ValidationError(`Invalid sortBy field: ${sortByParam}`);
    }
    if (sortOrderParam !== "asc" && sortOrderParam !== "desc") {
      throw new ValidationError(`Invalid sortOrder: ${sortOrderParam}`);
    }

    const records = await listRecords({
      category,
      archived,
      search: searchParam,
      sortBy: sortByParam as SortField,
      sortOrder: sortOrderParam as SortOrder,
    });

    return NextResponse.json({ records });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = createRequestSchema.parse(body);
    const { confirmDuplicate, ...recordInput } = parsed;

    const created = await createRecord(recordInput, { confirmDuplicate });
    let record = created;
    if (created.category !== RecordCategory.REJECTED_POSTS) {
      try {
        const folderPath = await ensureRecordFolder(created);
        record = await prisma.recruitmentRecord.update({
          where: { id: created.id },
          data: { folderPath },
        });
      } catch (err) {
        console.error("Auto-create folder failed:", err);
      }
    }
    const excelSync = await syncExcelWorkbook();
    return NextResponse.json({ record, excelSync }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

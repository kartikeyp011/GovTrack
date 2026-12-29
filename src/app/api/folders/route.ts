import { NextResponse } from "next/server";
import { RecordCategory } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";
import { toErrorResponse } from "@/lib/errors";
import {
  JOBS_BASE_DIR,
  inspectFolderDocuments,
  resolveRecordFolderPath,
  type DocumentStatus,
  type FolderDocumentInspection,
} from "@/lib/folders";

const STATUS_ORDER: Record<DocumentStatus, number> = {
  missing_both: 0,
  missing_form: 1,
  missing_receipt: 2,
  complete: 3,
};

export interface DocumentAuditItem extends FolderDocumentInspection {
  id: string;
  category: RecordCategory;
  institute: string;
  post: string;
  fees: string | null;
}

export async function GET() {
  try {
    const records = await prisma.recruitmentRecord.findMany({
      where: {
        isArchived: false,
        category: { not: RecordCategory.REJECTED_POSTS },
      },
      select: {
        id: true,
        category: true,
        institute: true,
        post: true,
        fees: true,
        folderPath: true,
        isDirectApply: true,
      },
      orderBy: [{ institute: "asc" }, { post: "asc" }],
    });

    const items: DocumentAuditItem[] = await Promise.all(
      records.map(async (rec) => {
        const targetPath = resolveRecordFolderPath(rec);
        const inspection = await inspectFolderDocuments(
          targetPath,
          rec.fees,
          rec.isDirectApply
        );
        return {
          id: rec.id,
          category: rec.category,
          institute: rec.institute,
          post: rec.post,
          fees: rec.fees,
          ...inspection,
        };
      })
    );

    items.sort((a, b) => {
      const orderDiff = STATUS_ORDER[a.docStatus] - STATUS_ORDER[b.docStatus];
      if (orderDiff !== 0) return orderDiff;
      const instDiff = a.institute.localeCompare(b.institute);
      if (instDiff !== 0) return instDiff;
      return a.post.localeCompare(b.post);
    });

    return NextResponse.json({
      baseDir: JOBS_BASE_DIR,
      items,
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}

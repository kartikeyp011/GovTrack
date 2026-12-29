import type { RecruitmentRecord } from "@/generated/prisma/client";
import { ChangeOperation, RecordCategory } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";
import {
  DuplicateWarningError,
  NotFoundError,
  ValidationError,
} from "@/lib/errors";
import {
  CATEGORY_LABELS,
  type CreateRecordInput,
  type UpdateRecordInput,
  parseFlexibleDateInput,
} from "@/lib/validation/record";
import { formatRecordLabel, logChange } from "@/lib/services/history";

export type SortField =
  | "updatedAt"
  | "createdAt"
  | "institute"
  | "closingDateExact"
  | "examDateExact";

export type SortOrder = "asc" | "desc";

export interface ListRecordsOptions {
  category?: RecordCategory;
  archived?: boolean;
  search?: string;
  sortBy?: SortField;
  sortOrder?: SortOrder;
}

function buildDateFields(input: Partial<CreateRecordInput>) {
  const result: {
    expectedDateText?: string | null;
    expectedDateExact?: string | null;
    startDateText?: string | null;
    startDateExact?: string | null;
    closingDateText?: string | null;
    closingDateExact?: string | null;
    examDateText?: string | null;
    examDateExact?: string | null;
    resultDateText?: string | null;
    resultDateExact?: string | null;
  } = {};

  if ("expectedDate" in input) {
    const parsed = parseFlexibleDateInput(input.expectedDate);
    result.expectedDateText = parsed.text;
    result.expectedDateExact = parsed.exact;
  }
  if ("startDate" in input) {
    const parsed = parseFlexibleDateInput(input.startDate);
    result.startDateText = parsed.text;
    result.startDateExact = parsed.exact;
  }
  if ("closingDate" in input) {
    const parsed = parseFlexibleDateInput(input.closingDate);
    result.closingDateText = parsed.text;
    result.closingDateExact = parsed.exact;
  }
  if ("examDate" in input) {
    const parsed = parseFlexibleDateInput(input.examDate);
    result.examDateText = parsed.text;
    result.examDateExact = parsed.exact;
  }
  if ("resultDate" in input) {
    const parsed = parseFlexibleDateInput(input.resultDate);
    result.resultDateText = parsed.text;
    result.resultDateExact = parsed.exact;
  }

  return result;
}

/**
 * Finds active (non-archived) records matching both Institute and Post
 * case-insensitively.
 */
export async function findActiveDuplicates(
  institute: string,
  post: string,
  excludeId?: string
): Promise<RecruitmentRecord[]> {
  const normInstitute = institute.trim().toLowerCase();
  const normPost = post.trim().toLowerCase();

  const activeRecords = await prisma.recruitmentRecord.findMany({
    where: {
      isArchived: false,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
  });

  return activeRecords.filter(
    (rec) =>
      rec.institute.trim().toLowerCase() === normInstitute &&
      rec.post.trim().toLowerCase() === normPost
  );
}

export async function listRecords(options: ListRecordsOptions = {}) {
  const {
    category,
    archived = false,
    search,
    sortBy = "updatedAt",
    sortOrder = "desc",
  } = options;

  const records = await prisma.recruitmentRecord.findMany({
    where: {
      isArchived: archived,
      ...(category ? { category } : {}),
    },
    orderBy: { [sortBy]: sortOrder },
  });

  if (!search || !search.trim()) {
    return records;
  }

  const q = search.trim().toLowerCase();
  return records.filter((rec) => {
    const haystack = [
      rec.institute,
      rec.post,
      rec.notificationNumber,
      rec.payLevel,
      rec.notes,
      rec.syllabus,
      rec.result,
      rec.rejectionReason,
      rec.nextStage,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return haystack.includes(q);
  });
}

export async function getRecordById(id: string) {
  const record = await prisma.recruitmentRecord.findUnique({
    where: { id },
  });
  if (!record) {
    throw new NotFoundError(`Record "${id}" not found`);
  }

  const history = await prisma.changeHistory.findMany({
    where: { recordId: id },
    orderBy: { createdAt: "desc" },
  });

  return { record, history };
}

export async function getPayLevelSuggestions(): Promise<string[]> {
  const rows = await prisma.recruitmentRecord.findMany({
    where: { payLevel: { not: null } },
    select: { payLevel: true },
    distinct: ["payLevel"],
  });

  return rows
    .map((r) => r.payLevel?.trim())
    .filter((v): v is string => Boolean(v))
    .sort((a, b) => a.localeCompare(b));
}

export async function createRecord(
  input: CreateRecordInput,
  options: { confirmDuplicate?: boolean; isSeedData?: boolean } = {}
) {
  if (!options.confirmDuplicate) {
    const duplicates = await findActiveDuplicates(input.institute, input.post);
    if (duplicates.length > 0) {
      throw new DuplicateWarningError(
        `An active record for "${input.institute} — ${input.post}" already exists.`,
        duplicates.map((d) => ({
          id: d.id,
          category: d.category,
          institute: d.institute,
          post: d.post,
          notificationNumber: d.notificationNumber,
        }))
      );
    }
  }

  const dateFields = buildDateFields(input);

  return prisma.$transaction(async (tx) => {
    const created = await tx.recruitmentRecord.create({
      data: {
        category: input.category,
        institute: input.institute,
        post: input.post,
        notificationNumber: input.notificationNumber ?? null,
        payLevel: input.payLevel ?? null,
        vacancies: input.vacancies ?? null,
        fees: input.fees ?? null,
        ...dateFields,
        duration: input.duration ?? null,
        syllabus: input.syllabus ?? null,
        rejectionReason: input.rejectionReason ?? null,
        nextStage: input.nextStage ?? null,
        result: input.result ?? null,
        notificationUrl: input.notificationUrl ?? null,
        applicationUrl: input.applicationUrl ?? null,
        userId: input.userId ?? null,
        password: input.password ?? null,
        idUsed: input.idUsed ?? null,
        notes: input.notes ?? null,
        isDirectApply: input.isDirectApply ?? false,
        isSeedData: options.isSeedData ?? false,
      },
    });

    await logChange(tx, {
      recordId: created.id,
      recordLabel: formatRecordLabel(created.institute, created.post),
      operation: ChangeOperation.CREATE,
      summary: `Created record in ${CATEGORY_LABELS[created.category]}`,
    });

    return created;
  });
}

const TRACKED_DIFF_FIELDS: Array<keyof RecruitmentRecord> = [
  "category",
  "institute",
  "post",
  "notificationNumber",
  "payLevel",
  "vacancies",
  "fees",
  "expectedDateText",
  "startDateText",
  "closingDateText",
  "examDateText",
  "resultDateText",
  "duration",
  "syllabus",
  "rejectionReason",
  "nextStage",
  "result",
  "notificationUrl",
  "applicationUrl",
  "userId",
  "password",
  "idUsed",
  "notes",
  "isDirectApply",
];

export async function updateRecord(
  id: string,
  input: UpdateRecordInput,
  options: { confirmDuplicate?: boolean } = {}
) {
  const existing = await prisma.recruitmentRecord.findUnique({
    where: { id },
  });
  if (!existing) {
    throw new NotFoundError(`Record "${id}" not found`);
  }

  const nextInstitute = input.institute ?? existing.institute;
  const nextPost = input.post ?? existing.post;

  if (
    !existing.isArchived &&
    !options.confirmDuplicate &&
    (nextInstitute.trim().toLowerCase() !== existing.institute.trim().toLowerCase() ||
      nextPost.trim().toLowerCase() !== existing.post.trim().toLowerCase())
  ) {
    const duplicates = await findActiveDuplicates(nextInstitute, nextPost, id);
    if (duplicates.length > 0) {
      throw new DuplicateWarningError(
        `Another active record for "${nextInstitute} — ${nextPost}" already exists.`,
        duplicates.map((d) => ({
          id: d.id,
          category: d.category,
          institute: d.institute,
          post: d.post,
          notificationNumber: d.notificationNumber,
        }))
      );
    }
  }

  const dateFields = buildDateFields(input);

  const updateData = {
    ...(input.category !== undefined ? { category: input.category } : {}),
    ...(input.institute !== undefined ? { institute: input.institute } : {}),
    ...(input.post !== undefined ? { post: input.post } : {}),
    ...(input.notificationNumber !== undefined
      ? { notificationNumber: input.notificationNumber }
      : {}),
    ...(input.payLevel !== undefined ? { payLevel: input.payLevel } : {}),
    ...(input.vacancies !== undefined ? { vacancies: input.vacancies } : {}),
    ...(input.fees !== undefined ? { fees: input.fees } : {}),
    ...dateFields,
    ...(input.duration !== undefined ? { duration: input.duration } : {}),
    ...(input.syllabus !== undefined ? { syllabus: input.syllabus } : {}),
    ...(input.rejectionReason !== undefined
      ? { rejectionReason: input.rejectionReason }
      : {}),
    ...(input.nextStage !== undefined ? { nextStage: input.nextStage } : {}),
    ...(input.result !== undefined ? { result: input.result } : {}),
    ...(input.notificationUrl !== undefined
      ? { notificationUrl: input.notificationUrl }
      : {}),
    ...(input.applicationUrl !== undefined
      ? { applicationUrl: input.applicationUrl }
      : {}),
    ...(input.userId !== undefined ? { userId: input.userId } : {}),
    ...(input.password !== undefined ? { password: input.password } : {}),
    ...(input.idUsed !== undefined ? { idUsed: input.idUsed } : {}),
    ...(input.notes !== undefined ? { notes: input.notes } : {}),
    ...(input.isDirectApply !== undefined
      ? { isDirectApply: input.isDirectApply }
      : {}),
  };

  return prisma.$transaction(async (tx) => {
    const updated = await tx.recruitmentRecord.update({
      where: { id },
      data: updateData,
    });

    const changes: Record<string, { from: unknown; to: unknown }> = {};
    for (const field of TRACKED_DIFF_FIELDS) {
      if (existing[field] !== updated[field]) {
        changes[field] = { from: existing[field], to: updated[field] };
      }
    }

    const changedKeys = Object.keys(changes);
    if (changedKeys.length > 0) {
      const categoryChanged = Boolean(changes.category);
      const summary = categoryChanged
        ? `Moved from ${CATEGORY_LABELS[existing.category]} to ${CATEGORY_LABELS[updated.category]}${
            changedKeys.length > 1
              ? ` and updated ${changedKeys.filter((k) => k !== "category").join(", ")}`
              : ""
          }`
        : `Updated ${changedKeys.join(", ")}`;

      await logChange(tx, {
        recordId: updated.id,
        recordLabel: formatRecordLabel(updated.institute, updated.post),
        operation: categoryChanged
          ? ChangeOperation.CATEGORY_CHANGE
          : ChangeOperation.UPDATE,
        summary,
        changes,
      });
    }

    return updated;
  });
}

/**
 * Moves a record to a different active category while preserving all stored fields.
 */
export async function moveRecordCategory(
  id: string,
  targetCategory: RecordCategory
) {
  const existing = await prisma.recruitmentRecord.findUnique({
    where: { id },
  });
  if (!existing) {
    throw new NotFoundError(`Record "${id}" not found`);
  }
  if (existing.isArchived) {
    throw new ValidationError(
      "Cannot move an archived record. Restore it first."
    );
  }
  if (existing.category === targetCategory) {
    return existing;
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.recruitmentRecord.update({
      where: { id },
      data: { category: targetCategory },
    });

    await logChange(tx, {
      recordId: updated.id,
      recordLabel: formatRecordLabel(updated.institute, updated.post),
      operation: ChangeOperation.CATEGORY_CHANGE,
      summary: `Moved from ${CATEGORY_LABELS[existing.category]} to ${CATEGORY_LABELS[targetCategory]}`,
      changes: {
        category: { from: existing.category, to: targetCategory },
      },
    });

    return updated;
  });
}

export async function archiveRecord(id: string) {
  const existing = await prisma.recruitmentRecord.findUnique({
    where: { id },
  });
  if (!existing) {
    throw new NotFoundError(`Record "${id}" not found`);
  }
  if (existing.isArchived) {
    return existing;
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.recruitmentRecord.update({
      where: { id },
      data: {
        isArchived: true,
        archivedAt: new Date(),
        originalCategory: existing.category,
      },
    });

    await logChange(tx, {
      recordId: updated.id,
      recordLabel: formatRecordLabel(updated.institute, updated.post),
      operation: ChangeOperation.ARCHIVE,
      summary: `Archived from ${CATEGORY_LABELS[existing.category]}`,
    });

    return updated;
  });
}

export async function restoreRecord(
  id: string,
  targetCategory?: RecordCategory
) {
  const existing = await prisma.recruitmentRecord.findUnique({
    where: { id },
  });
  if (!existing) {
    throw new NotFoundError(`Record "${id}" not found`);
  }
  if (!existing.isArchived) {
    return existing;
  }

  const restoredCategory =
    targetCategory ?? existing.originalCategory ?? existing.category;

  return prisma.$transaction(async (tx) => {
    const updated = await tx.recruitmentRecord.update({
      where: { id },
      data: {
        isArchived: false,
        archivedAt: null,
        originalCategory: null,
        category: restoredCategory,
      },
    });

    await logChange(tx, {
      recordId: updated.id,
      recordLabel: formatRecordLabel(updated.institute, updated.post),
      operation: ChangeOperation.RESTORE,
      summary: `Restored to ${CATEGORY_LABELS[restoredCategory]}`,
    });

    return updated;
  });
}

/**
 * Permanently deletes a record from SQLite while retaining its ChangeHistory.
 */
export async function deleteRecordPermanently(id: string) {
  const existing = await prisma.recruitmentRecord.findUnique({
    where: { id },
  });
  if (!existing) {
    throw new NotFoundError(`Record "${id}" not found`);
  }

  return prisma.$transaction(async (tx) => {
    await tx.recruitmentRecord.delete({
      where: { id },
    });

    await logChange(tx, {
      recordId: existing.id,
      recordLabel: formatRecordLabel(existing.institute, existing.post),
      operation: ChangeOperation.DELETE,
      summary: `Permanently deleted record from ${CATEGORY_LABELS[existing.category]}${
        existing.isArchived ? " (was archived)" : ""
      }`,
    });

    return { deletedId: existing.id };
  });
}

const REVERTIBLE_FIELDS = new Set<string>([
  "category",
  "institute",
  "post",
  "notificationNumber",
  "payLevel",
  "vacancies",
  "fees",
  "expectedDateText",
  "expectedDateExact",
  "startDateText",
  "startDateExact",
  "closingDateText",
  "closingDateExact",
  "examDateText",
  "examDateExact",
  "resultDateText",
  "resultDateExact",
  "duration",
  "syllabus",
  "rejectionReason",
  "nextStage",
  "result",
  "notificationUrl",
  "applicationUrl",
  "userId",
  "password",
  "idUsed",
  "notes",
]);

/**
 * Reverts a specific ChangeHistory entry for an active or archived record
 * and appends a new audit entry describing the revert.
 */
export async function revertChangeHistoryEntry(
  recordId: string,
  historyId: string
) {
  const [existing, entry] = await Promise.all([
    prisma.recruitmentRecord.findUnique({ where: { id: recordId } }),
    prisma.changeHistory.findUnique({ where: { id: historyId } }),
  ]);

  if (!existing) {
    throw new NotFoundError(`Record "${recordId}" not found`);
  }
  if (!entry || entry.recordId !== recordId) {
    throw new NotFoundError(
      `History entry "${historyId}" not found for record "${recordId}"`
    );
  }

  if (entry.operation === ChangeOperation.ARCHIVE) {
    if (!existing.isArchived) {
      throw new ValidationError("Record is already active.");
    }
    const restoredCategory = existing.originalCategory ?? existing.category;
    return prisma.$transaction(async (tx) => {
      const updated = await tx.recruitmentRecord.update({
        where: { id: recordId },
        data: {
          isArchived: false,
          archivedAt: null,
          originalCategory: null,
          category: restoredCategory,
        },
      });
      await logChange(tx, {
        recordId: updated.id,
        recordLabel: formatRecordLabel(updated.institute, updated.post),
        operation: ChangeOperation.RESTORE,
        summary: `Reverted archive (${entry.summary})`,
      });
      return updated;
    });
  }

  if (entry.operation === ChangeOperation.RESTORE) {
    if (existing.isArchived) {
      throw new ValidationError("Record is already archived.");
    }
    return prisma.$transaction(async (tx) => {
      const updated = await tx.recruitmentRecord.update({
        where: { id: recordId },
        data: {
          isArchived: true,
          archivedAt: new Date(),
          originalCategory: existing.category,
        },
      });
      await logChange(tx, {
        recordId: updated.id,
        recordLabel: formatRecordLabel(updated.institute, updated.post),
        operation: ChangeOperation.ARCHIVE,
        summary: `Reverted restore (${entry.summary})`,
      });
      return updated;
    });
  }

  if (
    entry.operation !== ChangeOperation.UPDATE &&
    entry.operation !== ChangeOperation.CATEGORY_CHANGE
  ) {
    throw new ValidationError(
      `Cannot revert a ${entry.operation} history entry.`
    );
  }

  if (!entry.changesJson) {
    throw new ValidationError(
      "This history entry has no field-level diff to revert."
    );
  }

  let parsedChanges: Record<string, { from?: unknown; to?: unknown }>;
  try {
    parsedChanges = JSON.parse(entry.changesJson) as Record<
      string,
      { from?: unknown; to?: unknown }
    >;
  } catch {
    throw new ValidationError("Invalid change history diff payload.");
  }

  const updateData: Record<string, unknown> = {};
  const reverseChanges: Record<string, { from: unknown; to: unknown }> = {};
  const existingRecordMap = existing as unknown as Record<string, unknown>;

  for (const [key, diff] of Object.entries(parsedChanges)) {
    if (!REVERTIBLE_FIELDS.has(key) || !diff || typeof diff !== "object") {
      continue;
    }
    if (!("from" in diff)) continue;

    if (key === "category" || key === "institute" || key === "post") {
      if (typeof diff.from !== "string" || diff.from.trim().length === 0) {
        continue;
      }
      updateData[key] = diff.from;
      reverseChanges[key] = {
        from: existingRecordMap[key] ?? null,
        to: diff.from,
      };
    } else {
      const nextVal = diff.from === undefined ? null : diff.from;
      updateData[key] = nextVal;
      reverseChanges[key] = {
        from: existingRecordMap[key] ?? null,
        to: nextVal,
      };
    }
  }

  if (Object.keys(updateData).length === 0) {
    throw new ValidationError(
      "No revertible fields were found in this history entry."
    );
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.recruitmentRecord.update({
      where: { id: recordId },
      data: updateData,
    });

    await logChange(tx, {
      recordId: updated.id,
      recordLabel: formatRecordLabel(updated.institute, updated.post),
      operation:
        "category" in updateData
          ? ChangeOperation.CATEGORY_CHANGE
          : ChangeOperation.UPDATE,
      summary: `Reverted: ${entry.summary}`,
      changes: reverseChanges,
    });

    return updated;
  });
}

import type { Prisma } from "@/generated/prisma/client";
import type { ChangeOperation } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";

export function formatRecordLabel(institute: string, post: string): string {
  return `${institute} — ${post}`;
}

export interface LogChangeInput {
  recordId: string;
  recordLabel: string;
  operation: ChangeOperation;
  summary: string;
  changes?: Record<string, { from: unknown; to: unknown }>;
}

/**
 * Appends an immutable audit entry inside an existing database transaction.
 */
export async function logChange(
  tx: Prisma.TransactionClient,
  input: LogChangeInput
) {
  return tx.changeHistory.create({
    data: {
      recordId: input.recordId,
      recordLabel: input.recordLabel,
      operation: input.operation,
      summary: input.summary,
      changesJson: input.changes ? JSON.stringify(input.changes) : null,
    },
  });
}

export async function listChangeHistory(options?: {
  recordId?: string;
  limit?: number;
}) {
  const limit = Math.min(Math.max(options?.limit ?? 100, 1), 500);
  return prisma.changeHistory.findMany({
    where: options?.recordId ? { recordId: options.recordId } : undefined,
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

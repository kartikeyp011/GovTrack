import path from "node:path";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Resolves the SQLite datasource URL to an absolute file path at runtime.
 * Prisma CLI resolves relative `file:` URLs from `prisma/schema.prisma`,
 * whereas Next.js server bundles resolve them from `process.cwd()`.
 */
function resolveDatabaseUrl(): string {
  const overridePath = process.env.GOVTRACK_DB_PATH;
  if (overridePath) {
    return `file:${path.resolve(overridePath).replace(/\\/g, "/")}`;
  }

  const envUrl = process.env.DATABASE_URL;
  if (envUrl && !envUrl.startsWith("file:.")) {
    return envUrl;
  }

  const absoluteDbPath = path.resolve(process.cwd(), "data", "govtrack.db");
  return `file:${absoluteDbPath.replace(/\\/g, "/")}`;
}

/**
 * Shared PrismaClient singleton for server-side database access.
 * Reused across hot reloads in development to avoid opening extra SQLite handles.
 */
export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasourceUrl: resolveDatabaseUrl(),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

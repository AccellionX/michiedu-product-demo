import { PrismaClient } from "@prisma/client";
import fs from "node:fs";
import path from "node:path";

function resolveDatabaseUrl(): string {
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL;
  }

  // Vercel serverless: writable path is /tmp. Seeded template is copied on first boot.
  if (process.env.VERCEL) {
    return "file:/tmp/michiedu-demo.db";
  }

  return "file:./dev.db";
}

function ensureVercelSqlite(): void {
  if (!process.env.VERCEL) return;

  const target = "/tmp/michiedu-demo.db";
  const candidates = [
    path.join(process.cwd(), "prisma", "demo.db"),
    path.join(process.cwd(), "prisma", "dev.db"),
  ];

  if (fs.existsSync(target) && fs.statSync(target).size > 0) {
    return;
  }

  for (const source of candidates) {
    if (fs.existsSync(source) && fs.statSync(source).size > 0) {
      fs.copyFileSync(source, target);
      return;
    }
  }
}

process.env.DATABASE_URL = resolveDatabaseUrl();
ensureVercelSqlite();

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export async function writeAudit(input: {
  action: string;
  entityType: string;
  entityId?: string;
  parentId?: string;
  severity?: "INFO" | "WARN" | "ERROR";
  detail: Record<string, unknown>;
}) {
  return prisma.auditLog.create({
    data: {
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      parentId: input.parentId,
      severity: input.severity ?? "INFO",
      detail: JSON.stringify(input.detail),
    },
  });
}

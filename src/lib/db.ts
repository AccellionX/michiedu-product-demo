import { PrismaClient } from "@prisma/client";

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

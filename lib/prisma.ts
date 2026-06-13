import { PrismaClient } from "@prisma/client";

// В dev-режиме Next.js пересоздаёт модули при каждом изменении файла,
// поэтому храним единственный экземпляр PrismaClient в global,
// чтобы не открывать новое соединение с БД при каждом hot-reload.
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

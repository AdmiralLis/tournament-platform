import { PrismaClient } from "@prisma/client";

/**
 * SQLite рассчитан на одного писателя. WAL позволяет читателям не блокировать
 * запись, а busy_timeout заставляет запрос подождать освобождения блокировки
 * вместо мгновенной ошибки SQLITE_BUSY.
 *
 * PRAGMA-ы выполняются один раз при создании клиента. В dev-режиме клиент
 * переиспользуется через globalThis, поэтому в лог попадает однократный вызов.
 */
async function applyPragmas(client: PrismaClient) {
  try {
    // PRAGMA-ы, которые возвращают строку результата (journal_mode, busy_timeout),
    // нельзя выполнять через $executeRaw: SQLite отвечает ошибкой P2010.
    // Поэтому все PRAGMA идут через $queryRawUnsafe.
    await client.$queryRawUnsafe("PRAGMA journal_mode = WAL;");
    await client.$queryRawUnsafe("PRAGMA busy_timeout = 5000;");
    await client.$queryRawUnsafe("PRAGMA foreign_keys = ON;");
  } catch (error) {
    // На этапе `prisma generate` таблиц ещё нет — это не повод падать.
    console.warn("[prisma] не удалось применить PRAGMA:", error);
  }
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const client = new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
  void applyPragmas(client);
  return client;
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

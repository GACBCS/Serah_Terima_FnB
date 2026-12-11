import "server-only";
import { createDb, type Db } from "./client";

export * as schema from "./schema";

const globalForDb = globalThis as unknown as { __db?: Promise<Db> };

export function getDb(): Promise<Db> {
  if (!globalForDb.__db) {
    globalForDb.__db = createDb();
  }
  return globalForDb.__db;
}

export type { Db };

import { drizzle as drizzlePg } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type Db = ReturnType<typeof drizzlePg<typeof schema>>;

export const LOCAL_DB_DIR = ".data.nosync/pglite";

/**
 * Membuat koneksi database.
 * - DATABASE_URL diisi (Neon / Postgres lain): pakai postgres-js.
 * - DATABASE_URL kosong: pakai PGlite (Postgres yang berjalan di dalam Node,
 *   disimpan di folder .data.nosync/) supaya bisa dicoba di komputer tanpa install Postgres.
 */
export async function createDb(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const client = postgres(url, {
      prepare: false,
      max: Number(process.env.DB_POOL_MAX) || 5,
    });
    return drizzlePg(client, { schema });
  }
  if (process.env.VERCEL) {
    throw new Error("DATABASE_URL belum diatur di Vercel.");
  }
  const { mkdirSync } = await import("node:fs");
  mkdirSync(LOCAL_DB_DIR, { recursive: true });
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle: drizzleLite } = await import("drizzle-orm/pglite");
  const client = new PGlite(LOCAL_DB_DIR);
  // Tipe PGlite dan postgres-js sama-sama PgDatabase; API query identik.
  return drizzleLite(client, { schema }) as unknown as Db;
}

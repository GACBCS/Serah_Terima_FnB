/**
 * Menjalankan migrasi database (folder drizzle/).
 * Dipanggil otomatis saat build di Vercel, dan lewat `npm run db:migrate` di lokal.
 */
import { createDb } from "../src/db/client";

async function main() {
  const db = await createDb();
  if (process.env.DATABASE_URL) {
    const { migrate } = await import("drizzle-orm/postgres-js/migrator");
    await migrate(db, { migrationsFolder: "drizzle" });
  } else {
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await migrate(db as any, { migrationsFolder: "drizzle" });
  }
  console.log("Migrasi database selesai.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Migrasi gagal:", err);
  process.exit(1);
});

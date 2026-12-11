import "server-only";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { getDb, schema, type Db } from "@/db";
import type { Category, Unit } from "@/db/schema";

const { items, suppliers, stockMovements, photos, users } = schema;

export type ItemOption = {
  id: number;
  name: string;
  unit: Unit;
  category: Category | null;
  stock: number;
};

export type StockRow = ItemOption & { minStock: number | null; active: boolean };

/** Stok semua barang = jumlah seluruh pergerakan stok. */
export async function getStockRows(db?: Db): Promise<StockRow[]> {
  const conn = db ?? (await getDb());
  const rows = await conn
    .select({
      id: items.id,
      name: items.name,
      unit: items.unit,
      category: items.category,
      minStock: items.minStock,
      active: items.active,
      stock: sql<string>`coalesce(sum(${stockMovements.qty}), 0)`,
    })
    .from(items)
    .leftJoin(stockMovements, eq(stockMovements.itemId, items.id))
    .groupBy(items.id)
    .orderBy(asc(items.name));
  return rows.map((r) => ({ ...r, stock: Number(r.stock) }));
}

export async function getStockFor(db: Db, itemIds: number[]): Promise<Map<number, number>> {
  if (itemIds.length === 0) return new Map();
  const rows = await db
    .select({
      itemId: stockMovements.itemId,
      stock: sql<string>`coalesce(sum(${stockMovements.qty}), 0)`,
    })
    .from(stockMovements)
    .where(inArray(stockMovements.itemId, itemIds))
    .groupBy(stockMovements.itemId);
  return new Map(rows.map((r) => [r.itemId, Number(r.stock)]));
}

export async function getItemOptions(): Promise<ItemOption[]> {
  return (await getStockRows())
    .filter((r) => r.active)
    .map(({ id, name, unit, category, stock }) => ({ id, name, unit, category, stock }));
}

export async function getSupplierOptions() {
  const db = await getDb();
  return db
    .select({ id: suppliers.id, name: suppliers.name })
    .from(suppliers)
    .where(eq(suppliers.active, true))
    .orderBy(asc(suppliers.name));
}

export async function getPhotos(kind: "receipt" | "issue", refId: number) {
  const db = await getDb();
  return db
    .select({ id: photos.id, key: photos.storageKey, label: photos.label })
    .from(photos)
    .where(and(eq(photos.kind, kind), eq(photos.refId, refId)))
    .orderBy(asc(photos.id));
}

export async function getUserNames(): Promise<Map<number, string>> {
  const db = await getDb();
  const rows = await db.select({ id: users.id, name: users.name }).from(users);
  return new Map(rows.map((r) => [r.id, r.name]));
}

/**
 * Cari barang berdasarkan nama (tanpa beda huruf besar/kecil), atau buat baru
 * tanpa jenis (belum dikategorikan). Dipakai saat user mengetik barang manual.
 */
export async function findOrCreateItem(
  db: Db,
  name: string,
  unit: Unit,
  userId: number,
): Promise<number> {
  const clean = name.trim().replace(/\s+/g, " ");
  const [existing] = await db
    .select({ id: items.id })
    .from(items)
    .where(sql`lower(${items.name}) = lower(${clean})`);
  if (existing) return existing.id;
  const [created] = await db
    .insert(items)
    .values({ name: clean, unit, createdBy: userId })
    .returning({ id: items.id });
  return created.id;
}

export async function findOrCreateSupplier(db: Db, name: string): Promise<number> {
  const clean = name.trim().replace(/\s+/g, " ");
  const [existing] = await db
    .select({ id: suppliers.id })
    .from(suppliers)
    .where(sql`lower(${suppliers.name}) = lower(${clean})`);
  if (existing) return existing.id;
  const [created] = await db
    .insert(suppliers)
    .values({ name: clean })
    .returning({ id: suppliers.id });
  return created.id;
}

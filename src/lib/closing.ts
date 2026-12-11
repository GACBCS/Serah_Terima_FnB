import "server-only";
import { and, desc, eq, gt, gte, inArray, lte, sql } from "drizzle-orm";
import { schema, type Db } from "@/db";
import type { Unit } from "@/db/schema";
import { getStockRows } from "./data";

export type ClosingCandidate = {
  itemId: number;
  name: string;
  unit: Unit;
  carryIn: number;
  received: number;
  available: number;
};

export async function getLastClosing(db: Db) {
  const [last] = await db
    .select()
    .from(schema.dailyClosings)
    .orderBy(desc(schema.dailyClosings.closingDate))
    .limit(1);
  return last ?? null;
}

const round = (n: number) => Math.round(n * 1000) / 1000;

/**
 * Barang perishable yang perlu ditutup:
 * tersedia = stok saat ini; diterima = penerimaan (+koreksi) sejak tutup harian terakhir;
 * sisa kemarin = tersedia − diterima.
 */
export async function getClosingCandidates(db: Db): Promise<ClosingCandidate[]> {
  const last = await getLastClosing(db);
  const stock = (await getStockRows(db)).filter((r) => r.category === "perishable");
  if (stock.length === 0) return [];
  const { stockMovements } = schema;
  const receivedRows = await db
    .select({
      itemId: stockMovements.itemId,
      qty: sql<string>`coalesce(sum(${stockMovements.qty}), 0)`,
    })
    .from(stockMovements)
    .where(
      and(
        inArray(
          stockMovements.itemId,
          stock.map((s) => s.id),
        ),
        inArray(stockMovements.type, ["receipt", "receipt_correction"]),
        last ? gt(stockMovements.createdAt, last.createdAt) : undefined,
      ),
    )
    .groupBy(stockMovements.itemId);
  const received = new Map(receivedRows.map((r) => [r.itemId, Number(r.qty)]));

  return stock
    .map((s) => {
      const rec = round(received.get(s.id) ?? 0);
      return {
        itemId: s.id,
        name: s.name,
        unit: s.unit,
        received: rec,
        available: round(s.stock),
        carryIn: round(s.stock - rec),
      };
    })
    .filter((c) => c.available !== 0 || c.received !== 0);
}

export async function getClosingHistory(
  db: Db,
  limit = 30,
  range?: { from: string; to: string },
) {
  const { dailyClosings, dailyClosingLines, items, users } = schema;
  const heads = await db
    .select({
      id: dailyClosings.id,
      closingDate: dailyClosings.closingDate,
      notes: dailyClosings.notes,
      createdAt: dailyClosings.createdAt,
      closedBy: users.name,
    })
    .from(dailyClosings)
    .innerJoin(users, eq(users.id, dailyClosings.closedBy))
    .where(
      range
        ? and(gte(dailyClosings.closingDate, range.from), lte(dailyClosings.closingDate, range.to))
        : undefined,
    )
    .orderBy(desc(dailyClosings.closingDate))
    .limit(limit);
  if (heads.length === 0) return [];
  const lines = await db
    .select({
      closingId: dailyClosingLines.closingId,
      itemName: items.name,
      unit: items.unit,
      carryIn: dailyClosingLines.carryIn,
      received: dailyClosingLines.received,
      leftover: dailyClosingLines.leftover,
      waste: dailyClosingLines.waste,
      wasteReason: dailyClosingLines.wasteReason,
      used: dailyClosingLines.used,
    })
    .from(dailyClosingLines)
    .innerJoin(items, eq(items.id, dailyClosingLines.itemId))
    .where(
      inArray(
        dailyClosingLines.closingId,
        heads.map((h) => h.id),
      ),
    )
    .orderBy(items.name);
  return heads.map((h) => ({ ...h, lines: lines.filter((l) => l.closingId === h.id) }));
}

export type ClosingHistory = Awaited<ReturnType<typeof getClosingHistory>>;

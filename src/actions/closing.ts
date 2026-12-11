"use server";

import { and, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb, schema, type Db } from "@/db";
import { requireUser } from "@/lib/auth";
import { getClosingCandidates, getLastClosing } from "@/lib/closing";
import { formatDate } from "@/lib/format";
import { fmt } from "@/lib/i18n/dictionaries";
import { getDict } from "@/lib/i18n/server";
import { isSupervisor } from "@/lib/roles";
import type { ActionResult } from "./receipts";

const closeSchema = z.object({
  closingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().trim().max(1000),
  lines: z.array(
    z.object({
      itemId: z.number().int().positive(),
      leftover: z.number().min(0).max(1_000_000),
      waste: z.number().min(0).max(1_000_000),
      wasteReason: z.string().trim().max(300),
    }),
  ),
});

const round = (n: number) => Math.round(n * 1000) / 1000;

class ClosingError extends Error {}

export async function closeDay(input: z.input<typeof closeSchema>): Promise<ActionResult> {
  const user = await requireUser();
  const { t, locale } = await getDict();
  const parsed = closeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: t.common.unknownError };
  const data = parsed.data;

  const db = await getDb();
  const result = await db.transaction(async (txRaw): Promise<ActionResult> => {
    const tx = txRaw as unknown as Db;
    // Kunci tabel supaya dua orang tidak menutup hari yang sama bersamaan.
    await tx.execute(sql`LOCK TABLE daily_closings IN EXCLUSIVE MODE`);
    const last = await getLastClosing(tx);
    if (last && data.closingDate === last.closingDate) {
      return { ok: false, error: t.closing.alreadyClosed };
    }
    if (last && data.closingDate < last.closingDate) {
      return { ok: false, error: fmt(t.closing.mustBeAfter, { date: formatDate(last.closingDate, locale) }) };
    }

    const candidates = await getClosingCandidates(tx);
    const input = new Map(data.lines.map((l) => [l.itemId, l]));

    const [closing] = await tx
      .insert(schema.dailyClosings)
      .values({ closingDate: data.closingDate, closedBy: user.id, notes: data.notes || null })
      .returning({ id: schema.dailyClosings.id });

    for (const c of candidates) {
      const l = input.get(c.itemId);
      // Barang yang tidak diisi dianggap: tidak ada sisa, tidak ada buang (habis terpakai).
      const leftover = round(l?.leftover ?? 0);
      const waste = round(l?.waste ?? 0);
      const available = Math.max(c.available, 0);
      if (leftover + waste > available + 1e-9) {
        throw new ClosingError(fmt(t.closing.invalidQty, { item: c.name, n: available }));
      }
      const used = round(available - leftover - waste);
      const [row] = await tx
        .insert(schema.dailyClosingLines)
        .values({
          closingId: closing.id,
          itemId: c.itemId,
          carryIn: c.carryIn,
          received: c.received,
          leftover,
          waste,
          wasteReason: l?.wasteReason || null,
          used,
        })
        .returning({ id: schema.dailyClosingLines.id });
      const movements = [
        { type: "waste" as const, qty: -waste },
        { type: "daily_usage" as const, qty: -used },
      ].filter((m) => m.qty !== 0);
      for (const m of movements) {
        await tx.insert(schema.stockMovements).values({
          itemId: c.itemId,
          type: m.type,
          qty: m.qty,
          refId: row.id,
          createdBy: user.id,
        });
      }
    }
    return { ok: true, id: closing.id };
  }).catch((err) => {
    if (err instanceof ClosingError) return { ok: false as const, error: err.message };
    throw err;
  });

  revalidatePath("/", "layout");
  return result;
}


/** Membatalkan tutup harian terakhir (mis. salah input). Hanya supervisor/admin. */
export async function cancelClosing(closingId: number): Promise<ActionResult> {
  const user = await requireUser();
  const { t } = await getDict();
  if (!isSupervisor(user.role)) return { ok: false, error: t.common.forbidden };

  const db = await getDb();
  const result = await db.transaction(async (txRaw): Promise<ActionResult> => {
    const tx = txRaw as unknown as Db;
    await tx.execute(sql`LOCK TABLE daily_closings IN EXCLUSIVE MODE`);
    const last = await getLastClosing(tx);
    if (!last || last.id !== closingId) return { ok: false, error: t.closing.onlyLast };
    const lineIds = (
      await tx
        .select({ id: schema.dailyClosingLines.id })
        .from(schema.dailyClosingLines)
        .where(eq(schema.dailyClosingLines.closingId, closingId))
    ).map((r) => r.id);
    if (lineIds.length) {
      await tx
        .delete(schema.stockMovements)
        .where(
          and(
            inArray(schema.stockMovements.type, ["waste", "daily_usage"]),
            inArray(schema.stockMovements.refId, lineIds),
          ),
        );
    }
    await tx.delete(schema.dailyClosings).where(eq(schema.dailyClosings.id, closingId));
    return { ok: true };
  });
  revalidatePath("/", "layout");
  return result;
}

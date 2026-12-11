"use server";

import { inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb, schema, type Db } from "@/db";
import { requireUser } from "@/lib/auth";
import { getStockFor } from "@/lib/data";
import { parseWibLocalInput } from "@/lib/format";
import { fmt } from "@/lib/i18n/dictionaries";
import { getDict } from "@/lib/i18n/server";
import { isValidPhotoKey } from "@/lib/storage";
import type { ActionResult } from "./receipts";

const createSchema = z.object({
  takenAt: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/),
  purpose: z.enum(schema.purposeEnum.enumValues),
  note: z.string().trim().max(1000),
  lines: z
    .array(
      z.object({
        itemId: z.number().int().positive(),
        qty: z.number().positive().max(1_000_000),
        note: z.string().trim().max(300),
      }),
    )
    .min(1),
  photos: z
    .array(
      z.object({
        key: z.string().refine(isValidPhotoKey),
        label: z.enum(schema.photoLabelEnum.enumValues),
      }),
    )
    .max(20),
});

export async function createIssue(input: z.input<typeof createSchema>): Promise<ActionResult> {
  const user = await requireUser();
  const { t } = await getDict();
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: t.common.unknownError };
  const data = parsed.data;

  const db = await getDb();
  return db.transaction(async (txRaw): Promise<ActionResult> => {
    const tx = txRaw as unknown as Db;
    const itemIds = [...new Set(data.lines.map((l) => l.itemId))];
    const itemRows = await tx
      .select({ id: schema.items.id, name: schema.items.name, unit: schema.items.unit, category: schema.items.category })
      .from(schema.items)
      .where(inArray(schema.items.id, itemIds))
      .for("update");
    const itemMap = new Map(itemRows.map((i) => [i.id, i]));
    if (itemRows.length !== itemIds.length) return { ok: false, error: t.common.unknownError };
    if (itemRows.some((i) => i.category === "perishable")) {
      return { ok: false, error: t.issue.perishableNote };
    }

    // Stok tidak boleh minus.
    const stock = await getStockFor(tx, itemIds);
    const need = new Map<number, number>();
    for (const l of data.lines) need.set(l.itemId, (need.get(l.itemId) ?? 0) + l.qty);
    for (const [itemId, qty] of need) {
      const available = stock.get(itemId) ?? 0;
      if (qty > available + 1e-9) {
        const item = itemMap.get(itemId)!;
        return {
          ok: false,
          error: fmt(t.issue.insufficient, { item: item.name, n: available, unit: t.units[item.unit] }),
        };
      }
    }

    const [issue] = await tx
      .insert(schema.issues)
      .values({
        takenBy: user.id,
        takenAt: parseWibLocalInput(data.takenAt),
        purpose: data.purpose,
        note: data.note || null,
      })
      .returning({ id: schema.issues.id });

    for (const l of data.lines) {
      const [row] = await tx
        .insert(schema.issueLines)
        .values({ issueId: issue.id, itemId: l.itemId, qty: l.qty, note: l.note || null })
        .returning({ id: schema.issueLines.id });
      await tx.insert(schema.stockMovements).values({
        itemId: l.itemId,
        type: "issue",
        qty: -l.qty,
        refId: row.id,
        createdBy: user.id,
      });
    }

    if (data.photos.length) {
      await tx.insert(schema.photos).values(
        data.photos.map((p) => ({
          kind: "issue" as const,
          refId: issue.id,
          label: p.label,
          storageKey: p.key,
          uploadedBy: user.id,
        })),
      );
    }
    revalidatePath("/", "layout");
    return { ok: true, id: issue.id };
  });
}

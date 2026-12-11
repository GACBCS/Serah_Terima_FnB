"use server";

import { and, eq, inArray, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb, schema, type Db } from "@/db";
import { requireUser } from "@/lib/auth";
import { findOrCreateItem, findOrCreateSupplier } from "@/lib/data";
import { parseWibLocalInput } from "@/lib/format";
import { getDict } from "@/lib/i18n/server";
import { isSupervisor } from "@/lib/roles";
import { isValidPhotoKey } from "@/lib/storage";

export type ActionResult = { ok: true; id?: number } | { ok: false; error: string };

const nameRef = z.object({
  id: z.number().int().positive().nullable(),
  name: z.string().trim().max(120),
});

const photoInput = z.object({
  key: z.string().refine(isValidPhotoKey),
  label: z.enum(schema.photoLabelEnum.enumValues),
});

const createSchema = z.object({
  supplier: nameRef,
  receivedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/),
  notes: z.string().trim().max(1000),
  lines: z
    .array(
      z.object({
        item: nameRef,
        unit: z.enum(schema.unitEnum.enumValues),
        qty: z.number().positive().max(1_000_000),
        note: z.string().trim().max(300),
      }),
    )
    .min(1),
  photos: z.array(photoInput).max(20),
});

export async function createReceipt(input: z.input<typeof createSchema>): Promise<ActionResult> {
  const user = await requireUser();
  const { t } = await getDict();
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) {
    const noLines = parsed.error.issues.some((i) => i.path[0] === "lines");
    return { ok: false, error: noLines ? t.receipt.noLines : t.common.unknownError };
  }
  const data = parsed.data;
  if (data.lines.some((l) => !l.item.id && !l.item.name)) {
    return { ok: false, error: t.receipt.noLines };
  }

  const db = await getDb();
  const id = await db.transaction(async (txRaw) => {
    const tx = txRaw as unknown as Db;
    let supplierId: number | null = data.supplier.id;
    if (!supplierId && data.supplier.name) {
      supplierId = await findOrCreateSupplier(tx, data.supplier.name);
    }
    const [receipt] = await tx
      .insert(schema.receipts)
      .values({
        supplierId,
        receivedAt: parseWibLocalInput(data.receivedAt),
        receivedBy: user.id,
        notes: data.notes || null,
      })
      .returning({ id: schema.receipts.id });

    for (const line of data.lines) {
      const itemId =
        line.item.id ?? (await findOrCreateItem(tx, line.item.name, line.unit, user.id));
      const [row] = await tx
        .insert(schema.receiptLines)
        .values({
          receiptId: receipt.id,
          itemId,
          qtyReceived: line.qty,
          note: line.note || null,
        })
        .returning({ id: schema.receiptLines.id });
      // Opsi 1: stok langsung bertambah saat diterima.
      await tx.insert(schema.stockMovements).values({
        itemId,
        type: "receipt",
        qty: line.qty,
        refId: row.id,
        createdBy: user.id,
      });
    }

    if (data.photos.length) {
      await tx.insert(schema.photos).values(
        data.photos.map((p) => ({
          kind: "receipt" as const,
          refId: receipt.id,
          label: p.label,
          storageKey: p.key,
          uploadedBy: user.id,
        })),
      );
    }
    return receipt.id;
  });

  revalidatePath("/", "layout");
  return { ok: true, id };
}

const verifySchema = z.object({
  receiptId: z.number().int().positive(),
  notes: z.string().trim().max(1000),
  lines: z.array(
    z.object({
      lineId: z.number().int().positive(),
      qtyVerified: z.number().min(0).max(1_000_000),
    }),
  ),
  categories: z.record(z.string(), z.enum(schema.categoryEnum.enumValues)),
});

export async function verifyReceipt(input: z.input<typeof verifySchema>): Promise<ActionResult> {
  const user = await requireUser();
  const { t } = await getDict();
  if (!isSupervisor(user.role)) return { ok: false, error: t.receipt.onlyVerifiers };
  const parsed = verifySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: t.common.unknownError };
  const data = parsed.data;

  const db = await getDb();
  const result = await db.transaction(async (txRaw): Promise<ActionResult> => {
    const tx = txRaw as unknown as Db;
    const [receipt] = await tx
      .select({ status: schema.receipts.status })
      .from(schema.receipts)
      .where(eq(schema.receipts.id, data.receiptId))
      .for("update");
    if (!receipt) return { ok: false, error: t.common.unknownError };
    if (receipt.status === "verified") return { ok: false, error: t.receipt.alreadyVerified };

    const lines = await tx
      .select({
        id: schema.receiptLines.id,
        itemId: schema.receiptLines.itemId,
        qtyReceived: schema.receiptLines.qtyReceived,
      })
      .from(schema.receiptLines)
      .where(eq(schema.receiptLines.receiptId, data.receiptId));

    // Barang baru wajib diberi jenis (perishable/groceries) saat verifikasi.
    const uncategorized = await tx
      .select({ id: schema.items.id })
      .from(schema.items)
      .where(
        and(
          inArray(
            schema.items.id,
            lines.map((l) => l.itemId),
          ),
          isNull(schema.items.category),
        ),
      );
    for (const item of uncategorized) {
      const category = data.categories[String(item.id)];
      if (!category) return { ok: false, error: t.receipt.categoryRequired };
      await tx.update(schema.items).set({ category }).where(eq(schema.items.id, item.id));
    }

    const actual = new Map(data.lines.map((l) => [l.lineId, l.qtyVerified]));
    for (const line of lines) {
      const qtyVerified = actual.get(line.id) ?? line.qtyReceived;
      await tx
        .update(schema.receiptLines)
        .set({ qtyVerified })
        .where(eq(schema.receiptLines.id, line.id));
      const diff = Math.round((qtyVerified - line.qtyReceived) * 1000) / 1000;
      if (diff !== 0) {
        await tx.insert(schema.stockMovements).values({
          itemId: line.itemId,
          type: "receipt_correction",
          qty: diff,
          refId: line.id,
          createdBy: user.id,
        });
      }
    }

    await tx
      .update(schema.receipts)
      .set({
        status: "verified",
        verifiedBy: user.id,
        verifiedAt: new Date(),
        verifyNotes: data.notes || null,
      })
      .where(eq(schema.receipts.id, data.receiptId));
    return { ok: true, id: data.receiptId };
  });

  revalidatePath("/", "layout");
  return result;
}

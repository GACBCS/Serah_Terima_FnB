import { asc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb, schema } from "@/db";
import { PhotoGallery } from "@/components/photo-picker";
import { CategoryBadge, StatusBadge } from "@/components/status-badge";
import { VerifyForm } from "@/components/verify-form";
import { requireUser } from "@/lib/auth";
import { getPhotos } from "@/lib/data";
import { formatDateTime, formatQty } from "@/lib/format";
import { fmt } from "@/lib/i18n/dictionaries";
import { getDict } from "@/lib/i18n/server";
import { isSupervisor } from "@/lib/roles";

const { receipts, receiptLines, suppliers, users, items } = schema;

export default async function ReceiptDetailPage({ params }: PageProps<"/receipts/[id]">) {
  const user = await requireUser();
  const { t, locale } = await getDict();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();

  const receiver = alias(users, "receiver");
  const verifier = alias(users, "verifier");
  const db = await getDb();
  const [receipt] = await db
    .select({
      id: receipts.id,
      receivedAt: receipts.receivedAt,
      status: receipts.status,
      notes: receipts.notes,
      verifiedAt: receipts.verifiedAt,
      verifyNotes: receipts.verifyNotes,
      supplier: suppliers.name,
      receiver: receiver.name,
      verifier: verifier.name,
    })
    .from(receipts)
    .leftJoin(suppliers, eq(suppliers.id, receipts.supplierId))
    .innerJoin(receiver, eq(receiver.id, receipts.receivedBy))
    .leftJoin(verifier, eq(verifier.id, receipts.verifiedBy))
    .where(eq(receipts.id, id));
  if (!receipt) notFound();

  const [lines, photos] = await Promise.all([
    db
      .select({
        lineId: receiptLines.id,
        itemId: items.id,
        itemName: items.name,
        unit: items.unit,
        category: items.category,
        qtyReceived: receiptLines.qtyReceived,
        qtyVerified: receiptLines.qtyVerified,
        note: receiptLines.note,
      })
      .from(receiptLines)
      .innerJoin(items, eq(items.id, receiptLines.itemId))
      .where(eq(receiptLines.receiptId, id))
      .orderBy(asc(receiptLines.id)),
    getPhotos("receipt", id),
  ]);

  const canVerify = receipt.status === "pending" && isSupervisor(user.role);

  return (
    <div className="space-y-4">
      <Link href="/receipts" className="text-sm text-stone-500 hover:underline">
        ← {t.common.back}
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="page-title">{fmt(t.receipt.title, { id: receipt.id })}</h1>
        <StatusBadge status={receipt.status} />
      </div>

      <div className="card grid gap-3 text-sm sm:grid-cols-2">
        <Info label={t.common.supplier} value={receipt.supplier ?? "—"} />
        <Info label={t.receipt.receivedAt} value={formatDateTime(receipt.receivedAt, locale)} />
        <Info label={t.receipt.receivedBy} value={receipt.receiver} />
        <Info
          label={t.receipt.verifiedBy}
          value={
            receipt.verifier
              ? `${receipt.verifier} · ${formatDateTime(receipt.verifiedAt, locale)}`
              : "—"
          }
        />
        {receipt.notes && <Info label={t.common.notes} value={receipt.notes} />}
        {receipt.verifyNotes && <Info label={t.receipt.verifyNotes} value={receipt.verifyNotes} />}
      </div>

      <div className="card space-y-2">
        <h2 className="font-semibold">{t.common.photos}</h2>
        <PhotoGallery photos={photos} />
      </div>

      {canVerify ? (
        <VerifyForm receiptId={receipt.id} lines={lines} />
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="table">
            <thead>
              <tr>
                <th>{t.common.item}</th>
                <th>{t.common.category}</th>
                <th>{t.receipt.qtyReceived}</th>
                <th>{t.receipt.qtyVerified}</th>
                <th>{t.receipt.correction}</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l) => {
                const diff =
                  l.qtyVerified === null
                    ? null
                    : Math.round((l.qtyVerified - l.qtyReceived) * 1000) / 1000;
                return (
                  <tr key={l.lineId}>
                    <td>
                      {l.itemName}
                      {l.note && <div className="text-xs text-stone-500">{l.note}</div>}
                    </td>
                    <td>
                      <CategoryBadge category={l.category} />
                    </td>
                    <td className="whitespace-nowrap">
                      {formatQty(l.qtyReceived, locale)} {t.units[l.unit]}
                    </td>
                    <td className="whitespace-nowrap">
                      {l.qtyVerified === null ? "—" : `${formatQty(l.qtyVerified, locale)} ${t.units[l.unit]}`}
                    </td>
                    <td className={diff ? "font-medium text-red-700" : "text-stone-400"}>
                      {diff === null ? "—" : diff > 0 ? `+${formatQty(diff, locale)}` : formatQty(diff, locale)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {receipt.status === "pending" && !canVerify && (
        <p className="text-sm text-stone-500">{t.receipt.onlyVerifiers}</p>
      )}
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-stone-500">{label}</div>
      <div className="whitespace-pre-line">{value}</div>
    </div>
  );
}

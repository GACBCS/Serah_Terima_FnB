"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { verifyReceipt } from "@/actions/receipts";
import type { Category, Unit } from "@/db/schema";
import { useI18n } from "@/lib/i18n/client";
import { CategoryBadge } from "./status-badge";

export type VerifyLine = {
  lineId: number;
  itemId: number;
  itemName: string;
  unit: Unit;
  category: Category | null;
  qtyReceived: number;
  note: string | null;
};

export function VerifyForm({ receiptId, lines }: { receiptId: number; lines: VerifyLine[] }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const nf = new Intl.NumberFormat(locale === "id" ? "id-ID" : "en-GB", { maximumFractionDigits: 3 });
  const [qty, setQty] = useState<Record<number, string>>(() =>
    Object.fromEntries(lines.map((l) => [l.lineId, String(l.qtyReceived)])),
  );
  const [categories, setCategories] = useState<Record<string, Category | "">>({});
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const needCategory = Array.from(
    new Map(lines.filter((l) => !l.category).map((l) => [l.itemId, l])).values(),
  );

  const submit = () => {
    setError(null);
    const parsed = lines.map((l) => ({
      lineId: l.lineId,
      qtyVerified: Number(qty[l.lineId].replace(",", ".")),
    }));
    if (parsed.some((p) => !Number.isFinite(p.qtyVerified) || p.qtyVerified < 0)) {
      return setError(t.common.unknownError);
    }
    if (needCategory.some((l) => !categories[l.itemId])) {
      return setError(t.receipt.categoryRequired);
    }
    start(async () => {
      const res = await verifyReceipt({
        receiptId,
        notes,
        lines: parsed,
        categories: Object.fromEntries(
          Object.entries(categories).filter(([, v]) => v) as [string, Category][],
        ),
      });
      if (res.ok) router.refresh();
      else setError(res.error);
    });
  };

  return (
    <div className="card space-y-4 border-emerald-300">
      <h2 className="font-semibold">{t.receipt.verifyTitle}</h2>

      {needCategory.length > 0 && (
        <div className="space-y-2 rounded-lg bg-amber-50 p-3">
          <p className="text-sm font-medium text-amber-900">{t.receipt.needCategory}</p>
          {needCategory.map((l) => (
            <div key={l.itemId} className="grid grid-cols-[1fr_12rem] items-center gap-2">
              <span className="text-sm">{l.itemName}</span>
              <select
                className="input"
                value={categories[l.itemId] ?? ""}
                onChange={(e) =>
                  setCategories((c) => ({ ...c, [l.itemId]: e.target.value as Category }))
                }
              >
                <option value="">{t.receipt.chooseCategory}</option>
                <option value="perishable">{t.categories.perishable}</option>
                <option value="grocery">{t.categories.grocery}</option>
              </select>
            </div>
          ))}
        </div>
      )}

      <div className="overflow-x-auto">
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
              const v = Number((qty[l.lineId] ?? "").replace(",", "."));
              const diff = Number.isFinite(v) ? Math.round((v - l.qtyReceived) * 1000) / 1000 : 0;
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
                    {nf.format(l.qtyReceived)} {t.units[l.unit]}
                  </td>
                  <td>
                    <input
                      className="input w-28"
                      inputMode="decimal"
                      value={qty[l.lineId]}
                      onChange={(e) => setQty((q) => ({ ...q, [l.lineId]: e.target.value }))}
                    />
                  </td>
                  <td className={diff === 0 ? "text-stone-400" : "font-medium text-red-700"}>
                    {diff > 0 ? `+${nf.format(diff)}` : nf.format(diff)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div>
        <label className="label">
          {t.receipt.verifyNotes} <span className="font-normal text-stone-400">({t.common.optional})</span>
        </label>
        <textarea className="input" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
      {error && <p className="alert-error">{error}</p>}
      <button type="button" className="btn btn-primary" disabled={pending} onClick={submit}>
        {pending ? t.common.saving : t.receipt.verifySubmit}
      </button>
    </div>
  );
}

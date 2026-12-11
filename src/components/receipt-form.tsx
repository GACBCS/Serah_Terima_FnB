"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createReceipt } from "@/actions/receipts";
import type { Unit } from "@/db/schema";
import { Combobox, type ComboValue } from "./combobox";
import { PhotoPicker, type PickedPhoto } from "./photo-picker";
import { fmt } from "@/lib/i18n/dictionaries";
import { useI18n } from "@/lib/i18n/client";
import type { ItemOption } from "@/lib/data";

type Line = { key: number; item: ComboValue; unit: Unit; qty: string; note: string };

let nextKey = 1;
const emptyLine = (): Line => ({
  key: nextKey++,
  item: { id: null, name: "" },
  unit: "kg",
  qty: "",
  note: "",
});

export function ReceiptForm({
  items,
  suppliers,
  defaultReceivedAt,
}: {
  items: ItemOption[];
  suppliers: { id: number; name: string }[];
  defaultReceivedAt: string;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [supplier, setSupplier] = useState<ComboValue>({ id: null, name: "" });
  const [receivedAt, setReceivedAt] = useState(defaultReceivedAt);
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<Line[]>(() => [emptyLine(), emptyLine(), emptyLine()]);
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const itemById = new Map(items.map((i) => [i.id, i]));
  const itemOptions = items.map((i) => ({ id: i.id, name: i.name, hint: t.units[i.unit] }));

  const update = (key: number, patch: Partial<Line>) =>
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  const submit = () => {
    setError(null);
    const filled = lines.filter((l) => l.item.name.trim() || l.qty.trim());
    if (filled.length === 0) return setError(t.receipt.noLines);
    const payload = filled.map((l) => ({
      item: l.item,
      unit: l.item.id ? itemById.get(l.item.id)!.unit : l.unit,
      qty: Number(l.qty.replace(",", ".")),
      note: l.note,
    }));
    if (payload.some((l) => !l.item.name || !(l.qty > 0))) return setError(t.receipt.incompleteLine);
    start(async () => {
      const res = await createReceipt({
        supplier,
        receivedAt,
        notes,
        lines: payload,
        photos: photos.map(({ key, label }) => ({ key, label })),
      });
      if (res.ok) router.push(`/receipts/${res.id}`);
      else setError(res.error);
    });
  };

  return (
    <div className="space-y-5">
      <div className="card grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">{t.common.supplier}</label>
          <Combobox
            options={suppliers}
            value={supplier}
            onChange={setSupplier}
            placeholder={t.receipt.chooseSupplier}
            createLabel={(n) => fmt(t.receipt.newSupplier, { name: n })}
          />
        </div>
        <div>
          <label className="label">{t.receipt.receivedAt}</label>
          <input
            type="datetime-local"
            className="input"
            value={receivedAt}
            onChange={(e) => setReceivedAt(e.target.value)}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label">
            {t.common.photos} <span className="font-normal text-stone-400">({t.common.optional})</span>
          </label>
          <PhotoPicker value={photos} onChange={setPhotos} onBusyChange={setUploading} />
        </div>
      </div>

      <div className="card space-y-3">
        <h2 className="font-semibold">{t.receipt.lines}</h2>
        <div className="hidden grid-cols-[1fr_7rem_6rem_1fr_2rem] gap-2 text-xs font-medium text-stone-500 md:grid">
          <span>{t.common.item}</span>
          <span>{t.common.qty}</span>
          <span>{t.common.unit}</span>
          <span>{t.receipt.lineNote}</span>
          <span />
        </div>
        {lines.map((line, idx) => {
          const known = line.item.id ? itemById.get(line.item.id) : undefined;
          const isNew = !line.item.id && line.item.name.trim().length > 0;
          return (
            <div
              key={line.key}
              className="grid grid-cols-[1fr_6rem] gap-2 border-b border-stone-100 pb-3 md:grid-cols-[1fr_7rem_6rem_1fr_2rem] md:border-0 md:pb-0"
            >
              <div className="col-span-2 md:col-span-1">
                <span className="mb-1 block text-xs text-stone-400 md:hidden">
                  {idx + 1}. {t.common.item}
                </span>
                <Combobox
                  options={itemOptions}
                  value={line.item}
                  onChange={(item) => update(line.key, { item })}
                  placeholder={t.receipt.chooseItem}
                  createLabel={(n) => fmt(t.receipt.newItem, { name: n })}
                />
                {isNew && (
                  <span className="badge mt-1 bg-amber-100 text-amber-800">{t.receipt.newBadge}</span>
                )}
              </div>
              <input
                className="input"
                inputMode="decimal"
                placeholder={t.common.qty}
                value={line.qty}
                onChange={(e) => update(line.key, { qty: e.target.value })}
              />
              {known ? (
                <div className="input flex items-center bg-stone-50 text-stone-600">
                  {t.units[known.unit]}
                </div>
              ) : (
                <select
                  className="input"
                  value={line.unit}
                  onChange={(e) => update(line.key, { unit: e.target.value as Unit })}
                >
                  {(["kg", "pcs", "botol"] as const).map((u) => (
                    <option key={u} value={u}>
                      {t.units[u]}
                    </option>
                  ))}
                </select>
              )}
              <input
                className="input col-span-2 md:col-span-1"
                placeholder={`${t.receipt.lineNote} (${t.common.optional})`}
                value={line.note}
                onChange={(e) => update(line.key, { note: e.target.value })}
              />
              <button
                type="button"
                title={t.common.removeLine}
                className="col-span-2 text-sm text-red-700 md:col-span-1 md:text-lg"
                onClick={() =>
                  setLines((ls) => (ls.length > 1 ? ls.filter((l) => l.key !== line.key) : ls))
                }
              >
                <span className="md:hidden">{t.common.removeLine}</span>
                <span className="hidden md:inline">×</span>
              </button>
            </div>
          );
        })}
        <button type="button" className="btn" onClick={() => setLines((ls) => [...ls, emptyLine()])}>
          + {t.receipt.addLine}
        </button>
      </div>

      <div className="card">
        <label className="label">
          {t.common.notes} <span className="font-normal text-stone-400">({t.common.optional})</span>
        </label>
        <textarea className="input" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>

      {error && <p className="alert-error">{error}</p>}
      <button
        type="button"
        className="btn btn-primary w-full sm:w-auto"
        disabled={pending || uploading}
        onClick={submit}
      >
        {pending ? t.common.saving : t.receipt.submit}
      </button>
    </div>
  );
}

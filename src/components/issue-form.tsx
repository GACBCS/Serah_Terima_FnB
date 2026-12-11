"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createIssue } from "@/actions/issues";
import type { Purpose } from "@/db/schema";
import type { ItemOption } from "@/lib/data";
import { fmt } from "@/lib/i18n/dictionaries";
import { useI18n } from "@/lib/i18n/client";
import { Combobox, type ComboValue } from "./combobox";
import { PhotoPicker, type PickedPhoto } from "./photo-picker";

type Line = { key: number; item: ComboValue; qty: string; note: string };
let nextKey = 1;
const emptyLine = (): Line => ({ key: nextKey++, item: { id: null, name: "" }, qty: "", note: "" });

export function IssueForm({
  items,
  defaultTakenAt,
}: {
  items: ItemOption[];
  defaultTakenAt: string;
}) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [takenAt, setTakenAt] = useState(defaultTakenAt);
  const [purpose, setPurpose] = useState<Purpose>("daily_cooking");
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<Line[]>(() => [emptyLine(), emptyLine(), emptyLine()]);
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const itemById = new Map(items.map((i) => [i.id, i]));
  const nf = new Intl.NumberFormat(locale === "id" ? "id-ID" : "en-GB", { maximumFractionDigits: 3 });
  const options = items.map((i) => ({
    id: i.id,
    name: i.name,
    hint: `${nf.format(i.stock)} ${t.units[i.unit]}`,
  }));

  const update = (key: number, patch: Partial<Line>) =>
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  const submit = () => {
    setError(null);
    const filled = lines.filter((l) => l.item.name.trim() || l.qty.trim());
    const payload = filled.map((l) => ({
      itemId: l.item.id ?? 0,
      qty: Number(l.qty.replace(",", ".")),
      note: l.note,
    }));
    if (payload.length === 0) return setError(t.receipt.noLines);
    if (payload.some((l) => !l.itemId || !(l.qty > 0))) return setError(t.receipt.incompleteLine);
    start(async () => {
      const res = await createIssue({
        takenAt,
        purpose,
        note,
        lines: payload,
        photos: photos.map(({ key, label }) => ({ key, label })),
      });
      if (res.ok) router.push(`/issues?created=${res.id}`);
      else setError(res.error);
    });
  };

  return (
    <div className="space-y-5">
      <div className="card grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">{t.issue.purpose}</label>
          <select className="input" value={purpose} onChange={(e) => setPurpose(e.target.value as Purpose)}>
            {(["daily_cooking", "event", "damaged", "other"] as const).map((p) => (
              <option key={p} value={p}>
                {t.purposes[p]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">{t.issue.takenAt}</label>
          <input type="datetime-local" className="input" value={takenAt} onChange={(e) => setTakenAt(e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <label className="label">
            {t.common.notes} <span className="font-normal text-stone-400">({t.common.optional})</span>
          </label>
          <input className="input" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
      </div>

      <div className="card space-y-3">
        <h2 className="font-semibold">{t.receipt.lines}</h2>
        <p className="text-xs text-stone-500">{t.issue.perishableNote}</p>
        {lines.map((line, idx) => {
          const known = line.item.id ? itemById.get(line.item.id) : undefined;
          const invalid = !line.item.id && line.item.name.trim().length > 0;
          return (
            <div
              key={line.key}
              className="grid grid-cols-[1fr_6rem_auto] items-start gap-2 border-b border-stone-100 pb-3 md:grid-cols-[1fr_7rem_1fr_2rem] md:border-0 md:pb-0"
            >
              <div className="col-span-3 md:col-span-1">
                <span className="mb-1 block text-xs text-stone-400 md:hidden">
                  {idx + 1}. {t.common.item}
                </span>
                <Combobox
                  options={options}
                  value={line.item}
                  onChange={(item) => update(line.key, { item })}
                  placeholder={t.receipt.chooseItem}
                  allowCreate={false}
                  invalid={invalid}
                />
                {known && (
                  <span className="mt-1 block text-xs text-stone-500">
                    {fmt(t.issue.available, { n: `${nf.format(known.stock)} ${t.units[known.unit]}` })}
                  </span>
                )}
              </div>
              <input
                className="input"
                inputMode="decimal"
                placeholder={known ? t.units[known.unit] : t.common.qty}
                value={line.qty}
                onChange={(e) => update(line.key, { qty: e.target.value })}
              />
              <input
                className="input col-span-2 md:col-span-1"
                placeholder={`${t.receipt.lineNote} (${t.common.optional})`}
                value={line.note}
                onChange={(e) => update(line.key, { note: e.target.value })}
              />
              <button
                type="button"
                title={t.common.removeLine}
                className="px-2 text-lg text-red-700"
                onClick={() => setLines((ls) => (ls.length > 1 ? ls.filter((l) => l.key !== line.key) : ls))}
              >
                ×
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
          {t.common.photos} <span className="font-normal text-stone-400">({t.common.optional})</span>
        </label>
        <PhotoPicker value={photos} onChange={setPhotos} onBusyChange={setUploading} />
      </div>

      {error && <p className="alert-error">{error}</p>}
      <button type="button" className="btn btn-primary w-full sm:w-auto" disabled={pending || uploading} onClick={submit}>
        {pending ? t.common.saving : t.issue.submit}
      </button>
    </div>
  );
}

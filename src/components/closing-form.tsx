"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cancelClosing, closeDay } from "@/actions/closing";
import type { Unit } from "@/db/schema";
import { useI18n } from "@/lib/i18n/client";

type Candidate = {
  itemId: number;
  name: string;
  unit: Unit;
  carryIn: number;
  received: number;
  available: number;
};

type Row = { leftover: string; waste: string; wasteReason: string };

const num = (s: string) => (s.trim() === "" ? 0 : Number(s.replace(",", ".")));
const round = (n: number) => Math.round(n * 1000) / 1000;

export function ClosingForm({
  candidates,
  defaultDate,
}: {
  candidates: Candidate[];
  defaultDate: string;
}) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const nf = new Intl.NumberFormat(locale === "id" ? "id-ID" : "en-GB", { maximumFractionDigits: 3 });
  const [date, setDate] = useState(defaultDate);
  const [notes, setNotes] = useState("");
  const [rows, setRows] = useState<Record<number, Row>>(() =>
    Object.fromEntries(candidates.map((c) => [c.itemId, { leftover: "", waste: "", wasteReason: "" }])),
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const set = (id: number, patch: Partial<Row>) =>
    setRows((r) => ({ ...r, [id]: { ...r[id], ...patch } }));

  const submit = () => {
    setError(null);
    const lines = candidates.map((c) => ({
      itemId: c.itemId,
      leftover: num(rows[c.itemId].leftover),
      waste: num(rows[c.itemId].waste),
      wasteReason: rows[c.itemId].wasteReason,
    }));
    if (lines.some((l) => !Number.isFinite(l.leftover) || !Number.isFinite(l.waste) || l.leftover < 0 || l.waste < 0)) {
      return setError(t.common.unknownError);
    }
    start(async () => {
      const res = await closeDay({ closingDate: date, notes, lines });
      if (res.ok) router.refresh();
      else setError(res.error);
    });
  };

  return (
    <div className="card space-y-4">
      <p className="text-sm text-stone-600">{t.closing.help}</p>
      <div className="max-w-xs">
        <label className="label">{t.closing.date}</label>
        <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      <div className="overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th>{t.common.item}</th>
              <th>{t.closing.carryIn}</th>
              <th>{t.closing.received}</th>
              <th>{t.closing.available}</th>
              <th>{t.closing.leftover}</th>
              <th>{t.closing.waste}</th>
              <th>{t.closing.wasteReason}</th>
              <th>{t.closing.used}</th>
            </tr>
          </thead>
          <tbody>
            {candidates.map((c) => {
              const r = rows[c.itemId];
              const used = round(c.available - num(r.leftover) - num(r.waste));
              const u = t.units[c.unit];
              return (
                <tr key={c.itemId}>
                  <td className="font-medium">{c.name}</td>
                  <td className="whitespace-nowrap">{nf.format(c.carryIn)} {u}</td>
                  <td className="whitespace-nowrap">{nf.format(c.received)} {u}</td>
                  <td className="whitespace-nowrap font-medium">{nf.format(c.available)} {u}</td>
                  <td>
                    <input className="input w-24" inputMode="decimal" placeholder="0" value={r.leftover} onChange={(e) => set(c.itemId, { leftover: e.target.value })} />
                  </td>
                  <td>
                    <input className="input w-24" inputMode="decimal" placeholder="0" value={r.waste} onChange={(e) => set(c.itemId, { waste: e.target.value })} />
                  </td>
                  <td>
                    <input className="input min-w-32" value={r.wasteReason} disabled={num(r.waste) <= 0} onChange={(e) => set(c.itemId, { wasteReason: e.target.value })} />
                  </td>
                  <td className={`whitespace-nowrap font-medium ${Number.isFinite(used) && used < 0 ? "text-red-700" : ""}`}>
                    {Number.isFinite(used) ? nf.format(used) : "—"} {u}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div>
        <label className="label">
          {t.common.notes} <span className="font-normal text-stone-400">({t.common.optional})</span>
        </label>
        <input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
      {error && <p className="alert-error">{error}</p>}
      <button type="button" className="btn btn-primary" disabled={pending} onClick={submit}>
        {pending ? t.common.saving : t.closing.submit}
      </button>
    </div>
  );
}

export function CancelClosingButton({ closingId }: { closingId: number }) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      <button
        type="button"
        className="btn btn-danger btn-sm"
        disabled={pending}
        onClick={() => {
          if (!confirm(t.closing.cancelConfirm)) return;
          start(async () => {
            const res = await cancelClosing(closingId);
            if (res.ok) router.refresh();
            else setError(res.error);
          });
        }}
      >
        {t.closing.cancelLast}
      </button>
      {error && <p className="alert-error">{error}</p>}
    </div>
  );
}

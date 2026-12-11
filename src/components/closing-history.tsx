import type { ClosingHistory } from "@/lib/closing";
import { formatDate, formatDateTime, formatQty } from "@/lib/format";
import type { Dict, Locale } from "@/lib/i18n/dictionaries";

export function ClosingTable({
  closing,
  t,
  locale,
}: {
  closing: ClosingHistory[number];
  t: Dict;
  locale: Locale;
}) {
  const q = (n: number, unit: keyof Dict["units"]) => `${formatQty(n, locale)} ${t.units[unit]}`;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <span className="font-medium">{formatDate(closing.closingDate, locale)}</span>
        <span className="text-stone-500">
          {t.closing.closedBy}: {closing.closedBy} · {formatDateTime(closing.createdAt, locale)}
        </span>
      </div>
      {closing.notes && <p className="text-sm text-stone-600">{closing.notes}</p>}
      <div className="overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th>{t.common.item}</th>
              <th>{t.closing.carryIn}</th>
              <th>{t.closing.received}</th>
              <th>{t.closing.used}</th>
              <th>{t.closing.waste}</th>
              <th>{t.closing.leftover}</th>
            </tr>
          </thead>
          <tbody>
            {closing.lines.map((l, i) => (
              <tr key={i}>
                <td>{l.itemName}</td>
                <td className="whitespace-nowrap">{q(l.carryIn, l.unit)}</td>
                <td className="whitespace-nowrap">{q(l.received, l.unit)}</td>
                <td className="whitespace-nowrap font-medium">{q(l.used, l.unit)}</td>
                <td className="whitespace-nowrap">
                  {q(l.waste, l.unit)}
                  {l.wasteReason && <div className="text-xs text-stone-500">{l.wasteReason}</div>}
                </td>
                <td className="whitespace-nowrap">{q(l.leftover, l.unit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

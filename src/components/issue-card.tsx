import Link from "next/link";
import type { Dict, Locale } from "@/lib/i18n/dictionaries";
import { fmt } from "@/lib/i18n/dictionaries";
import { formatDateTime, formatQty } from "@/lib/format";
import type { IssueWithLines } from "@/lib/issues-query";

export function IssueCard({
  issue,
  t,
  locale,
  link = true,
  highlight,
}: {
  issue: IssueWithLines;
  t: Dict;
  locale: Locale;
  link?: boolean;
  highlight?: boolean;
}) {
  return (
    <div className={`card space-y-2 ${highlight ? "border-emerald-400 ring-2 ring-emerald-100" : ""}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="font-medium">
          {link ? (
            <Link href={`/issues/${issue.id}`} className="text-emerald-700 hover:underline">
              {fmt(t.issue.title, { id: issue.id })}
            </Link>
          ) : (
            fmt(t.issue.title, { id: issue.id })
          )}
          <span className="ml-2 badge bg-stone-100 text-stone-700">{t.purposes[issue.purpose]}</span>
        </div>
        <div className="text-sm text-stone-500">
          {issue.takenBy} · {formatDateTime(issue.takenAt, locale)}
        </div>
      </div>
      {issue.note && <p className="text-sm text-stone-600">{issue.note}</p>}
      <ul className="divide-y divide-stone-100 text-sm">
        {issue.lines.map((l, i) => (
          <li key={i} className="flex justify-between gap-3 py-1">
            <span>
              {l.itemName}
              {l.note && <span className="text-stone-500"> — {l.note}</span>}
            </span>
            <span className="whitespace-nowrap font-medium">
              {formatQty(l.qty, locale)} {t.units[l.unit]}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

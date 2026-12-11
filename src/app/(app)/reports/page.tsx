import Link from "next/link";
import { requireSupervisor } from "@/lib/auth";
import { formatQty, isIsoDate, todayWib } from "@/lib/format";
import { getDict } from "@/lib/i18n/server";
import { buildReport, REPORT_TYPES, type ReportType } from "@/lib/reports";

export default async function ReportsPage({ searchParams }: PageProps<"/reports">) {
  await requireSupervisor();
  const { t, locale } = await getDict();
  const sp = await searchParams;
  const today = todayWib();
  const type: ReportType = REPORT_TYPES.includes(sp.type as ReportType) ? (sp.type as ReportType) : "receipts";
  const from = isIsoDate(sp.from) ? sp.from : `${today.slice(0, 8)}01`;
  const to = isIsoDate(sp.to) ? sp.to : today;

  const report = await buildReport(type, from, to, t, locale);
  const labels: Record<ReportType, string> = {
    receipts: t.reports.receipts,
    issues: t.reports.issues,
    perishable: t.reports.perishable,
    stock: t.reports.stock,
  };
  const qs = (ty: ReportType) => `type=${ty}&from=${from}&to=${to}`;

  return (
    <div className="space-y-4">
      <h1 className="page-title">{t.reports.title}</h1>
      <div className="flex flex-wrap gap-2 text-sm">
        {REPORT_TYPES.map((ty) => (
          <Link
            key={ty}
            href={`/reports?${qs(ty)}`}
            className={`rounded-full border px-3 py-1 ${
              type === ty ? "border-emerald-700 bg-emerald-50 text-emerald-800" : "border-stone-300"
            }`}
          >
            {labels[ty]}
          </Link>
        ))}
      </div>

      <form className="card flex flex-wrap items-end gap-3">
        <input type="hidden" name="type" value={type} />
        {type !== "stock" && (
          <>
            <div>
              <label className="label">{t.common.from}</label>
              <input type="date" name="from" defaultValue={from} className="input" />
            </div>
            <div>
              <label className="label">{t.common.to}</label>
              <input type="date" name="to" defaultValue={to} className="input" />
            </div>
            <button className="btn">{t.common.filter}</button>
          </>
        )}
        <a href={`/reports/export?${qs(type)}`} className="btn btn-primary">
          ⬇ {t.common.exportCsv}
        </a>
      </form>

      <div className="card overflow-x-auto p-0">
        {report.rows.length === 0 ? (
          <p className="p-4 text-sm text-stone-500">{t.common.noData}</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                {report.headers.map((h, i) => (
                  <th key={i} className={report.numeric[i] ? "text-right" : ""}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {report.rows.map((row, r) => (
                <tr key={r}>
                  {row.map((c, i) => (
                    <td key={i} className={report.numeric[i] ? "text-right whitespace-nowrap" : "whitespace-nowrap"}>
                      {typeof c === "number" ? formatQty(c, locale) : (c ?? "—")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

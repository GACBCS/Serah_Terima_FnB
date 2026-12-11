import { getCurrentUser } from "@/lib/auth";
import { isIsoDate, todayWib } from "@/lib/format";
import { getDict } from "@/lib/i18n/server";
import { buildReport, REPORT_TYPES, toCsv, type ReportType } from "@/lib/reports";
import { isSupervisor } from "@/lib/roles";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user || !isSupervisor(user.role)) return new Response("forbidden", { status: 403 });

  const { t, locale } = await getDict();
  const sp = new URL(request.url).searchParams;
  const today = todayWib();
  const typeParam = sp.get("type") as ReportType;
  const type = REPORT_TYPES.includes(typeParam) ? typeParam : "receipts";
  const from = isIsoDate(sp.get("from")) ? sp.get("from")! : `${today.slice(0, 8)}01`;
  const to = isIsoDate(sp.get("to")) ? sp.get("to")! : today;

  const report = await buildReport(type, from, to, t, locale);
  const name = type === "stock" ? `${type}_${today}` : `${type}_${from}_${to}`;
  return new Response(toCsv(report, locale), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}.csv"`,
    },
  });
}

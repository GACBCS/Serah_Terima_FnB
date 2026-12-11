import { and, count, eq, gte, isNull, lt } from "drizzle-orm";
import Link from "next/link";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { getStockRows } from "@/lib/data";
import { endOfDayWib, formatQty, startOfDayWib, todayWib } from "@/lib/format";
import { fmt } from "@/lib/i18n/dictionaries";
import { getDict } from "@/lib/i18n/server";
import { isSupervisor } from "@/lib/roles";

export default async function DashboardPage({ searchParams }: PageProps<"/">) {
  const user = await requireUser();
  const { t, locale } = await getDict();
  const { forbidden } = await searchParams;
  const today = todayWib();
  const db = await getDb();

  const [[pending], [todayCount], [uncategorized], [closing], stock] = await Promise.all([
    db.select({ n: count() }).from(schema.receipts).where(eq(schema.receipts.status, "pending")),
    db
      .select({ n: count() })
      .from(schema.receipts)
      .where(
        and(
          gte(schema.receipts.receivedAt, startOfDayWib(today)),
          lt(schema.receipts.receivedAt, endOfDayWib(today)),
        ),
      ),
    db
      .select({ n: count() })
      .from(schema.items)
      .where(and(isNull(schema.items.category), eq(schema.items.active, true))),
    db
      .select({ id: schema.dailyClosings.id })
      .from(schema.dailyClosings)
      .where(eq(schema.dailyClosings.closingDate, today)),
    getStockRows(db),
  ]);
  const low = stock.filter((s) => s.active && s.minStock !== null && s.stock < s.minStock);

  return (
    <div className="space-y-5">
      {forbidden && <p className="alert-error">{t.common.forbidden}</p>}
      <h1 className="page-title">{fmt(t.dashboard.hello, { name: user.name })}</h1>

      <div className="grid gap-3 sm:grid-cols-3">
        <Link href="/receipts/new" className="btn btn-primary h-16 text-base">
          📦 {t.dashboard.newReceipt}
        </Link>
        <Link href="/issues/new" className="btn h-16 text-base">
          🧺 {t.dashboard.newIssue}
        </Link>
        <Link href="/closing" className="btn h-16 text-base">
          🌙 {t.dashboard.closing}
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat
          href="/receipts?status=pending"
          label={t.dashboard.pendingVerification}
          value={pending.n}
          warn={pending.n > 0 && isSupervisor(user.role)}
        />
        <Stat href="/receipts" label={t.dashboard.todayReceipts} value={todayCount.n} />
        <Stat
          href="/stock?filter=uncategorized"
          label={t.dashboard.uncategorized}
          value={uncategorized.n}
          warn={uncategorized.n > 0}
        />
      </div>

      <div className={closing ? "alert-success" : "alert-error"}>
        {closing ? t.dashboard.closingDone : t.dashboard.closingNotDone}
      </div>

      {low.length > 0 && (
        <div className="card space-y-2">
          <h2 className="font-semibold">{t.dashboard.lowStock}</h2>
          <ul className="divide-y divide-stone-100 text-sm">
            {low.map((s) => (
              <li key={s.id} className="flex justify-between py-1.5">
                <span>{s.name}</span>
                <span className="text-red-700">
                  {formatQty(s.stock, locale)} / {formatQty(s.minStock, locale)} {t.units[s.unit]}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Stat({
  href,
  label,
  value,
  warn,
}: {
  href: string;
  label: string;
  value: number;
  warn?: boolean;
}) {
  return (
    <Link href={href} className={`card block hover:bg-stone-50 ${warn ? "border-amber-300" : ""}`}>
      <div className="text-sm text-stone-500">{label}</div>
      <div className={`text-2xl font-semibold ${warn ? "text-amber-700" : ""}`}>{value}</div>
    </Link>
  );
}

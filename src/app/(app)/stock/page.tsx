import Link from "next/link";
import { CategoryBadge } from "@/components/status-badge";
import { requireUser } from "@/lib/auth";
import { getStockRows } from "@/lib/data";
import { formatQty } from "@/lib/format";
import { getDict } from "@/lib/i18n/server";
import { isAdmin } from "@/lib/roles";

const FILTERS = ["all", "perishable", "grocery", "uncategorized", "low"] as const;
type Filter = (typeof FILTERS)[number];

export default async function StockPage({ searchParams }: PageProps<"/stock">) {
  const user = await requireUser();
  const { t, locale } = await getDict();
  const sp = await searchParams;
  const filter: Filter = FILTERS.includes(sp.filter as Filter) ? (sp.filter as Filter) : "all";
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";

  const rows = (await getStockRows()).filter((r) => {
    if (!r.active) return false;
    if (q && !r.name.toLowerCase().includes(q)) return false;
    if (filter === "perishable" || filter === "grocery") return r.category === filter;
    if (filter === "uncategorized") return r.category === null;
    if (filter === "low") return r.minStock !== null && r.stock < r.minStock;
    return true;
  });

  const labels: Record<Filter, string> = {
    all: t.common.all,
    perishable: t.categories.perishable,
    grocery: t.categories.grocery,
    uncategorized: t.categories.none,
    low: t.stock.low,
  };

  return (
    <div className="space-y-4">
      <h1 className="page-title">{t.stock.title}</h1>
      <form className="flex gap-2">
        <input type="hidden" name="filter" value={filter} />
        <input name="q" defaultValue={q} placeholder={t.common.search} className="input max-w-xs" />
        <button className="btn">{t.common.search}</button>
      </form>
      <div className="flex flex-wrap gap-2 text-sm">
        {FILTERS.map((f) => (
          <Link
            key={f}
            href={`/stock?filter=${f}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
            className={`rounded-full border px-3 py-1 ${
              filter === f ? "border-emerald-700 bg-emerald-50 text-emerald-800" : "border-stone-300"
            }`}
          >
            {labels[f]}
          </Link>
        ))}
      </div>
      <div className="card overflow-x-auto p-0">
        {rows.length === 0 ? (
          <p className="p-4 text-sm text-stone-500">{t.common.noData}</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>{t.common.item}</th>
                <th>{t.common.category}</th>
                <th className="text-right">{t.stock.current}</th>
                <th className="text-right">{t.stock.min}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const low = r.minStock !== null && r.stock < r.minStock;
                return (
                  <tr key={r.id}>
                    <td>
                      {isAdmin(user.role) ? (
                        <Link href={`/admin/items?edit=${r.id}`} className="hover:underline">
                          {r.name}
                        </Link>
                      ) : (
                        r.name
                      )}
                    </td>
                    <td>
                      <CategoryBadge category={r.category} />
                    </td>
                    <td className={`text-right font-medium whitespace-nowrap ${low ? "text-red-700" : ""}`}>
                      {formatQty(r.stock, locale)} {t.units[r.unit]}
                    </td>
                    <td className="text-right whitespace-nowrap text-stone-500">
                      {r.minStock === null ? "—" : `${formatQty(r.minStock, locale)} ${t.units[r.unit]}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

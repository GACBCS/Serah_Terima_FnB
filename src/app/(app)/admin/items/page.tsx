import Link from "next/link";
import { ItemForm } from "@/components/admin-forms";
import { CategoryBadge } from "@/components/status-badge";
import { requireAdmin } from "@/lib/auth";
import { getStockRows } from "@/lib/data";
import { formatQty } from "@/lib/format";
import { getDict } from "@/lib/i18n/server";

export default async function AdminItemsPage({ searchParams }: PageProps<"/admin/items">) {
  await requireAdmin();
  const { t, locale } = await getDict();
  const editId = Number((await searchParams).edit);
  const items = await getStockRows();
  const editing = items.find((i) => i.id === editId);
  // Barang yang belum dikategorikan tampil paling atas.
  const sorted = [...items].sort(
    (a, b) => Number(a.category !== null) - Number(b.category !== null) || a.name.localeCompare(b.name),
  );

  return (
    <div className="space-y-4">
      <h1 className="page-title">{t.admin.items}</h1>
      <ItemForm key={editing?.id ?? "new"} item={editing} />
      <div className="card overflow-x-auto p-0">
        <table className="table">
          <thead>
            <tr>
              <th>{t.common.name}</th>
              <th>{t.common.category}</th>
              <th>{t.common.unit}</th>
              <th className="text-right">{t.stock.current}</th>
              <th className="text-right">{t.stock.min}</th>
              <th>{t.common.status}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {sorted.map((i) => (
              <tr key={i.id} className={i.active ? "" : "text-stone-400"}>
                <td>{i.name}</td>
                <td>
                  <CategoryBadge category={i.category} />
                </td>
                <td>{t.units[i.unit]}</td>
                <td className="text-right">{formatQty(i.stock, locale)}</td>
                <td className="text-right">{formatQty(i.minStock, locale)}</td>
                <td>{i.active ? t.common.active : t.common.inactive}</td>
                <td>
                  <Link href={`/admin/items?edit=${i.id}`} className="text-emerald-700 hover:underline">
                    {t.common.edit}
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

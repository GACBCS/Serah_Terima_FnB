import { asc } from "drizzle-orm";
import Link from "next/link";
import { getDb, schema } from "@/db";
import { SupplierForm } from "@/components/admin-forms";
import { requireAdmin } from "@/lib/auth";
import { getDict } from "@/lib/i18n/server";

export default async function AdminSuppliersPage({ searchParams }: PageProps<"/admin/suppliers">) {
  await requireAdmin();
  const { t } = await getDict();
  const editId = Number((await searchParams).edit);
  const db = await getDb();
  const suppliers = await db.select().from(schema.suppliers).orderBy(asc(schema.suppliers.name));
  const editing = suppliers.find((s) => s.id === editId);

  return (
    <div className="space-y-4">
      <h1 className="page-title">{t.admin.suppliers}</h1>
      <SupplierForm key={editing?.id ?? "new"} supplier={editing} />
      <div className="card overflow-x-auto p-0">
        <table className="table">
          <thead>
            <tr>
              <th>{t.common.name}</th>
              <th>{t.common.status}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {suppliers.map((s) => (
              <tr key={s.id} className={s.active ? "" : "text-stone-400"}>
                <td>{s.name}</td>
                <td>{s.active ? t.common.active : t.common.inactive}</td>
                <td>
                  <Link href={`/admin/suppliers?edit=${s.id}`} className="text-emerald-700 hover:underline">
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

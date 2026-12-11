import { asc } from "drizzle-orm";
import Link from "next/link";
import { getDb, schema } from "@/db";
import { UserForm } from "@/components/admin-forms";
import { requireAdmin } from "@/lib/auth";
import { getDict } from "@/lib/i18n/server";

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  await requireAdmin();
  const { t } = await getDict();
  const editId = Number((await searchParams).edit);
  const db = await getDb();
  const users = await db
    .select({
      id: schema.users.id,
      name: schema.users.name,
      username: schema.users.username,
      role: schema.users.role,
      active: schema.users.active,
    })
    .from(schema.users)
    .orderBy(asc(schema.users.name));
  const editing = users.find((u) => u.id === editId);

  return (
    <div className="space-y-4">
      <h1 className="page-title">{t.admin.users}</h1>
      <UserForm key={editing?.id ?? "new"} user={editing} />
      <div className="card overflow-x-auto p-0">
        <table className="table">
          <thead>
            <tr>
              <th>{t.common.name}</th>
              <th>{t.admin.username}</th>
              <th>{t.common.role}</th>
              <th>{t.common.status}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className={u.active ? "" : "text-stone-400"}>
                <td>{u.name}</td>
                <td>{u.username}</td>
                <td>{t.roles[u.role]}</td>
                <td>{u.active ? t.common.active : t.common.inactive}</td>
                <td>
                  <Link href={`/admin/users?edit=${u.id}`} className="text-emerald-700 hover:underline">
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

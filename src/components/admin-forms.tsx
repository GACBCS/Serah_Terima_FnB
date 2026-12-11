"use client";

import Link from "next/link";
import { useActionState } from "react";
import { saveItem, saveSupplier, saveUser } from "@/actions/admin";
import type { Category, Role, Unit } from "@/db/schema";
import { useI18n } from "@/lib/i18n/client";
import { ALL_ROLES } from "@/lib/roles";

function Actions({ pending, cancelHref }: { pending: boolean; cancelHref?: string }) {
  const { t } = useI18n();
  return (
    <div className="flex gap-2">
      <button className="btn btn-primary" disabled={pending}>
        {pending ? t.common.saving : t.common.save}
      </button>
      {cancelHref && (
        <Link href={cancelHref} className="btn">
          {t.common.cancel}
        </Link>
      )}
    </div>
  );
}

function ActiveToggle({ defaultChecked }: { defaultChecked: boolean }) {
  const { t } = useI18n();
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" name="active" defaultChecked={defaultChecked} className="size-4" />
      {t.common.active}
    </label>
  );
}

export function UserForm({
  user,
}: {
  user?: { id: number; name: string; username: string; role: Role; active: boolean };
}) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(saveUser, null);
  return (
    <form action={action} className="card space-y-3">
      <h2 className="font-semibold">{user ? `${t.common.edit}: ${user.name}` : t.admin.newUser}</h2>
      {state?.error && <p className="alert-error">{state.error}</p>}
      {user && <input type="hidden" name="id" value={user.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label">{t.common.name}</label>
          <input name="name" className="input" defaultValue={user?.name} required />
        </div>
        <div>
          <label className="label">{t.admin.username}</label>
          <input name="username" className="input" autoCapitalize="none" pattern="[a-zA-Z0-9._\-]{3,40}" defaultValue={user?.username} required />
        </div>
        <div>
          <label className="label">{t.common.role}</label>
          <select name="role" className="input" defaultValue={user?.role ?? "cook"}>
            {ALL_ROLES.map((r) => (
              <option key={r} value={r}>
                {t.roles[r]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">{user ? t.admin.resetPassword : t.admin.password}</label>
          <input name="password" type="password" minLength={6} className="input" autoComplete="new-password" required={!user} />
        </div>
      </div>
      {user && <ActiveToggle defaultChecked={user.active} />}
      <Actions pending={pending} cancelHref={user ? "/admin/users" : undefined} />
    </form>
  );
}

export function ItemForm({
  item,
}: {
  item?: { id: number; name: string; unit: Unit; category: Category | null; minStock: number | null; active: boolean };
}) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(saveItem, null);
  return (
    <form action={action} className="card space-y-3">
      <h2 className="font-semibold">{item ? `${t.common.edit}: ${item.name}` : t.admin.newItem}</h2>
      {state?.error && <p className="alert-error">{state.error}</p>}
      {item && <input type="hidden" name="id" value={item.id} />}
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <label className="label">{t.common.name}</label>
          <input name="name" className="input" defaultValue={item?.name} required />
        </div>
        <div>
          <label className="label">{t.common.unit}</label>
          <select name="unit" className="input" defaultValue={item?.unit ?? "kg"}>
            {(["kg", "pcs", "botol"] as const).map((u) => (
              <option key={u} value={u}>
                {t.units[u]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">{t.common.category}</label>
          <select name="category" className="input" defaultValue={item?.category ?? ""}>
            <option value="">{t.categories.none}</option>
            <option value="perishable">{t.categories.perishable}</option>
            <option value="grocery">{t.categories.grocery}</option>
          </select>
        </div>
        <div>
          <label className="label">
            {t.admin.minStock} <span className="font-normal text-stone-400">({t.common.optional})</span>
          </label>
          <input name="minStock" inputMode="decimal" className="input" defaultValue={item?.minStock ?? ""} />
        </div>
      </div>
      {item && <ActiveToggle defaultChecked={item.active} />}
      <Actions pending={pending} cancelHref={item ? "/admin/items" : undefined} />
    </form>
  );
}

export function SupplierForm({ supplier }: { supplier?: { id: number; name: string; active: boolean } }) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(saveSupplier, null);
  return (
    <form action={action} className="card space-y-3">
      <h2 className="font-semibold">{supplier ? `${t.common.edit}: ${supplier.name}` : t.admin.newSupplier}</h2>
      {state?.error && <p className="alert-error">{state.error}</p>}
      {supplier && <input type="hidden" name="id" value={supplier.id} />}
      <div className="max-w-md">
        <label className="label">{t.common.name}</label>
        <input name="name" className="input" defaultValue={supplier?.name} required />
      </div>
      {supplier && <ActiveToggle defaultChecked={supplier.active} />}
      <Actions pending={pending} cancelHref={supplier ? "/admin/suppliers" : undefined} />
    </form>
  );
}

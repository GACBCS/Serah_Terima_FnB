import { ChangePasswordForm } from "@/components/auth-forms";
import { requireUser } from "@/lib/auth";
import { getDict } from "@/lib/i18n/server";

export default async function AccountPage() {
  const user = await requireUser();
  const { t } = await getDict();
  return (
    <div className="max-w-md space-y-4">
      <h1 className="page-title">{t.account.title}</h1>
      <div className="card text-sm">
        <div className="font-medium">{user.name}</div>
        <div className="text-stone-500">
          @{user.username} · {t.roles[user.role]}
        </div>
      </div>
      <div className="card space-y-3">
        <h2 className="font-semibold">{t.account.changePassword}</h2>
        <ChangePasswordForm />
      </div>
    </div>
  );
}

import { redirect } from "next/navigation";
import { hasAnyUser } from "@/actions/auth";
import { LoginForm } from "@/components/auth-forms";
import { getCurrentUser } from "@/lib/auth";
import { getDict } from "@/lib/i18n/server";

export default async function LoginPage() {
  if (!(await hasAnyUser())) redirect("/setup");
  if (await getCurrentUser()) redirect("/");
  const { t } = await getDict();
  return (
    <div className="space-y-4">
      <h2 className="page-title">{t.login.title}</h2>
      <LoginForm />
    </div>
  );
}

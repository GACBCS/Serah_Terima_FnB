import { redirect } from "next/navigation";
import { hasAnyUser } from "@/actions/auth";
import { SetupForm } from "@/components/auth-forms";
import { getDict } from "@/lib/i18n/server";

export default async function SetupPage() {
  if (await hasAnyUser()) redirect("/login");
  const { t } = await getDict();
  return (
    <div className="space-y-4">
      <h2 className="page-title">{t.setup.title}</h2>
      <p className="text-sm text-stone-600">{t.setup.desc}</p>
      <SetupForm />
    </div>
  );
}

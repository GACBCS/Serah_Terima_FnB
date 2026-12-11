import { LanguageSwitcher } from "@/components/language-switcher";
import { getDict } from "@/lib/i18n/server";

export default async function AuthLayout({ children }: LayoutProps<"/">) {
  const { t } = await getDict();
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold text-emerald-800">{t.common.appName}</h1>
          <LanguageSwitcher />
        </div>
        <div className="card">{children}</div>
      </div>
    </main>
  );
}

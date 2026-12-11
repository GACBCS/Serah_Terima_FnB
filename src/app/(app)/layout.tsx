import Link from "next/link";
import type { ReactNode } from "react";
import { logout } from "@/actions/auth";
import { LanguageSwitcher } from "@/components/language-switcher";
import { NavLinks } from "@/components/nav-links";
import { requireUser } from "@/lib/auth";
import { getDict } from "@/lib/i18n/server";
import { isAdmin, isSupervisor } from "@/lib/roles";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const { t } = await getDict();

  const links = [
    { href: "/", label: t.nav.dashboard },
    { href: "/receipts", label: t.nav.receipts },
    { href: "/issues", label: t.nav.issues },
    { href: "/closing", label: t.nav.closing },
    { href: "/stock", label: t.nav.stock },
  ];
  if (isSupervisor(user.role)) links.push({ href: "/reports", label: t.nav.reports });
  if (isAdmin(user.role)) {
    links.push(
      { href: "/admin/users", label: t.nav.users },
      { href: "/admin/items", label: t.nav.items },
      { href: "/admin/suppliers", label: t.nav.suppliers },
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-5xl px-4 pt-3">
          <div className="mb-2 flex items-center justify-between gap-3">
            <Link href="/" className="font-semibold text-emerald-800">
              {t.common.appName}
            </Link>
            <div className="flex items-center gap-2">
              <LanguageSwitcher />
              <Link href="/account" className="hidden text-sm text-stone-600 hover:underline sm:inline">
                {user.name} · {t.roles[user.role]}
              </Link>
              <Link href="/account" className="text-sm text-stone-600 sm:hidden">
                {user.name}
              </Link>
              <form action={logout}>
                <button className="btn btn-sm">{t.common.logout}</button>
              </form>
            </div>
          </div>
          <NavLinks links={links} />
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-5">{children}</main>
    </div>
  );
}

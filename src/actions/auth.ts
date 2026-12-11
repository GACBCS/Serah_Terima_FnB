"use server";

import bcrypt from "bcryptjs";
import { count, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb, schema } from "@/db";
import { endSession, requireUser, startSession } from "@/lib/auth";
import { LOCALES, type Locale } from "@/lib/i18n/dictionaries";
import { getDict, LOCALE_COOKIE } from "@/lib/i18n/server";

export type FormState = { error?: string; success?: string } | null;

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const { t } = await getDict();
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const db = await getDb();
  const [user] = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.username, username));
  if (!user || !user.active || !(await bcrypt.compare(password, user.passwordHash))) {
    return { error: t.login.invalid };
  }
  await startSession(user.id);
  redirect("/");
}

export async function logout() {
  await endSession();
  redirect("/login");
}

export async function hasAnyUser(): Promise<boolean> {
  const db = await getDb();
  const [row] = await db.select({ n: count() }).from(schema.users);
  return row.n > 0;
}

/** Membuat Admin pertama. Hanya bisa dipakai saat belum ada user sama sekali. */
export async function setupAdmin(_prev: FormState, formData: FormData): Promise<FormState> {
  const { t } = await getDict();
  if (await hasAnyUser()) redirect("/login");
  const name = String(formData.get("name") ?? "").trim();
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!name || !/^[a-z0-9._-]{3,}$/.test(username)) {
    return { error: t.common.unknownError };
  }
  if (password.length < 6) return { error: t.admin.passwordMin };
  const db = await getDb();
  const [user] = await db
    .insert(schema.users)
    .values({
      name,
      username,
      role: "admin",
      passwordHash: await bcrypt.hash(password, 10),
    })
    .returning({ id: schema.users.id });
  await startSession(user.id);
  redirect("/");
}

export async function setLocale(locale: Locale) {
  if (!LOCALES.includes(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
}

export async function changePassword(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const me = await requireUser();
  const { t } = await getDict();
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  if (next.length < 6) return { error: t.admin.passwordMin };
  const db = await getDb();
  const [user] = await db
    .select({ hash: schema.users.passwordHash })
    .from(schema.users)
    .where(eq(schema.users.id, me.id));
  if (!user || !(await bcrypt.compare(current, user.hash))) {
    return { error: t.account.wrongPassword };
  }
  await db
    .update(schema.users)
    .set({ passwordHash: await bcrypt.hash(next, 10) })
    .where(eq(schema.users.id, me.id));
  return { success: t.account.changed };
}

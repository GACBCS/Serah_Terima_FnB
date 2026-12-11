"use server";

import bcrypt from "bcryptjs";
import { and, eq, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { getDict } from "@/lib/i18n/server";
import type { FormState } from "./auth";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const idOf = (f: FormData) => {
  const n = Number(f.get("id"));
  return Number.isInteger(n) && n > 0 ? n : null;
};

const userSchema = z.object({
  name: z.string().min(1).max(100),
  username: z.string().regex(/^[a-z0-9._-]{3,40}$/),
  role: z.enum(schema.roleEnum.enumValues),
  active: z.boolean(),
});

export async function saveUser(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireAdmin();
  const { t } = await getDict();
  const id = idOf(formData);
  const parsed = userSchema.safeParse({
    name: str(formData, "name"),
    username: str(formData, "username").toLowerCase(),
    role: str(formData, "role"),
    active: id ? formData.get("active") === "on" : true,
  });
  if (!parsed.success) return { error: t.common.unknownError };
  const data = parsed.data;
  const password = String(formData.get("password") ?? "");
  if ((!id || password) && password.length < 6) return { error: t.admin.passwordMin };
  if (id === me.id && (!data.active || data.role !== "admin")) {
    return { error: t.admin.cannotDeactivateSelf };
  }

  const db = await getDb();
  const [taken] = await db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(
      and(eq(schema.users.username, data.username), id ? ne(schema.users.id, id) : undefined),
    );
  if (taken) return { error: t.admin.usernameTaken };

  if (id) {
    await db
      .update(schema.users)
      .set({
        ...data,
        ...(password ? { passwordHash: await bcrypt.hash(password, 10) } : {}),
      })
      .where(eq(schema.users.id, id));
  } else {
    await db.insert(schema.users).values({ ...data, passwordHash: await bcrypt.hash(password, 10) });
  }
  revalidatePath("/admin/users");
  redirect("/admin/users");
}

const itemSchema = z.object({
  name: z.string().min(1).max(120),
  unit: z.enum(schema.unitEnum.enumValues),
  category: z.enum(schema.categoryEnum.enumValues).nullable(),
  minStock: z.number().min(0).nullable(),
  active: z.boolean(),
});

export async function saveItem(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireAdmin();
  const { t } = await getDict();
  const id = idOf(formData);
  const min = str(formData, "minStock").replace(",", ".");
  const parsed = itemSchema.safeParse({
    name: str(formData, "name").replace(/\s+/g, " "),
    unit: str(formData, "unit"),
    category: str(formData, "category") || null,
    minStock: min === "" ? null : Number(min),
    active: id ? formData.get("active") === "on" : true,
  });
  if (!parsed.success) return { error: t.common.unknownError };
  const data = parsed.data;

  const db = await getDb();
  const [taken] = await db
    .select({ id: schema.items.id })
    .from(schema.items)
    .where(
      and(
        sql`lower(${schema.items.name}) = lower(${data.name})`,
        id ? ne(schema.items.id, id) : undefined,
      ),
    );
  if (taken) return { error: t.admin.nameTaken };

  if (id) await db.update(schema.items).set(data).where(eq(schema.items.id, id));
  else await db.insert(schema.items).values({ ...data, createdBy: me.id });
  revalidatePath("/", "layout");
  redirect("/admin/items");
}

export async function saveSupplier(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const { t } = await getDict();
  const id = idOf(formData);
  const name = str(formData, "name").replace(/\s+/g, " ");
  const active = id ? formData.get("active") === "on" : true;
  if (!name || name.length > 120) return { error: t.common.unknownError };

  const db = await getDb();
  const [taken] = await db
    .select({ id: schema.suppliers.id })
    .from(schema.suppliers)
    .where(
      and(
        sql`lower(${schema.suppliers.name}) = lower(${name})`,
        id ? ne(schema.suppliers.id, id) : undefined,
      ),
    );
  if (taken) return { error: t.admin.nameTaken };

  if (id) await db.update(schema.suppliers).set({ name, active }).where(eq(schema.suppliers.id, id));
  else await db.insert(schema.suppliers).values({ name });
  revalidatePath("/admin/suppliers");
  redirect("/admin/suppliers");
}

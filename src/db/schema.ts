import {
  boolean,
  date,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", [
  "admin",
  "fnb_staff",
  "hnc",
  "head_ga",
  "security",
  "cook",
  "cook_helper",
]);

export const unitEnum = pgEnum("unit", ["kg", "pcs", "botol"]);

export const categoryEnum = pgEnum("category", ["perishable", "grocery"]);

export const receiptStatusEnum = pgEnum("receipt_status", [
  "pending",
  "verified",
]);

export const purposeEnum = pgEnum("purpose", [
  "daily_cooking",
  "event",
  "damaged",
  "other",
]);

export const movementTypeEnum = pgEnum("movement_type", [
  "receipt",
  "receipt_correction",
  "issue",
  "daily_usage",
  "waste",
  "adjustment",
]);

export const photoKindEnum = pgEnum("photo_kind", ["receipt", "issue"]);

export const photoLabelEnum = pgEnum("photo_label", [
  "delivery_note",
  "goods",
  "other",
]);

const qty = (name: string) =>
  numeric(name, { precision: 12, scale: 3, mode: "number" });

const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: roleEnum("role").notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

export const suppliers = pgTable("suppliers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

export const items = pgTable("items", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  unit: unitEnum("unit").notNull(),
  // null = belum dikategorikan (barang baru yang diinput manual)
  category: categoryEnum("category"),
  minStock: qty("min_stock"),
  active: boolean("active").notNull().default(true),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: createdAt(),
});

export const receipts = pgTable(
  "receipts",
  {
    id: serial("id").primaryKey(),
    supplierId: integer("supplier_id").references(() => suppliers.id),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull(),
    receivedBy: integer("received_by")
      .notNull()
      .references(() => users.id),
    notes: text("notes"),
    status: receiptStatusEnum("status").notNull().default("pending"),
    verifiedBy: integer("verified_by").references(() => users.id),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    verifyNotes: text("verify_notes"),
    createdAt: createdAt(),
  },
  (t) => [
    index("receipts_received_at_idx").on(t.receivedAt),
    index("receipts_status_idx").on(t.status),
  ],
);

export const receiptLines = pgTable("receipt_lines", {
  id: serial("id").primaryKey(),
  receiptId: integer("receipt_id")
    .notNull()
    .references(() => receipts.id, { onDelete: "cascade" }),
  itemId: integer("item_id")
    .notNull()
    .references(() => items.id),
  qtyReceived: qty("qty_received").notNull(),
  qtyVerified: qty("qty_verified"),
  note: text("note"),
});

export const issues = pgTable(
  "issues",
  {
    id: serial("id").primaryKey(),
    takenBy: integer("taken_by")
      .notNull()
      .references(() => users.id),
    takenAt: timestamp("taken_at", { withTimezone: true }).notNull(),
    purpose: purposeEnum("purpose").notNull(),
    note: text("note"),
    createdAt: createdAt(),
  },
  (t) => [index("issues_taken_at_idx").on(t.takenAt)],
);

export const issueLines = pgTable("issue_lines", {
  id: serial("id").primaryKey(),
  issueId: integer("issue_id")
    .notNull()
    .references(() => issues.id, { onDelete: "cascade" }),
  itemId: integer("item_id")
    .notNull()
    .references(() => items.id),
  qty: qty("qty").notNull(),
  note: text("note"),
});

export const dailyClosings = pgTable("daily_closings", {
  id: serial("id").primaryKey(),
  closingDate: date("closing_date", { mode: "string" }).notNull().unique(),
  closedBy: integer("closed_by")
    .notNull()
    .references(() => users.id),
  notes: text("notes"),
  createdAt: createdAt(),
});

export const dailyClosingLines = pgTable("daily_closing_lines", {
  id: serial("id").primaryKey(),
  closingId: integer("closing_id")
    .notNull()
    .references(() => dailyClosings.id, { onDelete: "cascade" }),
  itemId: integer("item_id")
    .notNull()
    .references(() => items.id),
  // sisa dari tutup harian sebelumnya
  carryIn: qty("carry_in").notNull(),
  // diterima sejak tutup harian sebelumnya (termasuk koreksi verifikasi)
  received: qty("received").notNull(),
  leftover: qty("leftover").notNull(),
  waste: qty("waste").notNull(),
  wasteReason: text("waste_reason"),
  used: qty("used").notNull(),
});

export const photos = pgTable(
  "photos",
  {
    id: serial("id").primaryKey(),
    kind: photoKindEnum("kind").notNull(),
    refId: integer("ref_id").notNull(),
    label: photoLabelEnum("label").notNull().default("other"),
    storageKey: text("storage_key").notNull(),
    uploadedBy: integer("uploaded_by").references(() => users.id),
    createdAt: createdAt(),
  },
  (t) => [index("photos_ref_idx").on(t.kind, t.refId)],
);

// Sumber kebenaran stok: stok sebuah barang = SUM(qty) semua pergerakannya.
export const stockMovements = pgTable(
  "stock_movements",
  {
    id: serial("id").primaryKey(),
    itemId: integer("item_id")
      .notNull()
      .references(() => items.id),
    type: movementTypeEnum("type").notNull(),
    qty: qty("qty").notNull(),
    refId: integer("ref_id"),
    createdBy: integer("created_by").references(() => users.id),
    createdAt: createdAt(),
  },
  (t) => [
    index("stock_movements_item_idx").on(t.itemId),
    index("stock_movements_created_idx").on(t.createdAt),
    uniqueIndex("stock_movements_unique_ref").on(t.type, t.refId, t.itemId),
  ],
);

export type Role = (typeof roleEnum.enumValues)[number];
export type Unit = (typeof unitEnum.enumValues)[number];
export type Category = (typeof categoryEnum.enumValues)[number];
export type Purpose = (typeof purposeEnum.enumValues)[number];
export type PhotoLabel = (typeof photoLabelEnum.enumValues)[number];

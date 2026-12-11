import "server-only";
import { and, asc, desc, eq, gte, lt } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getDb, schema } from "@/db";
import { getClosingHistory } from "./closing";
import { getStockRows } from "./data";
import { endOfDayWib, formatDate, formatDateTime, startOfDayWib } from "./format";
import type { Dict, Locale } from "./i18n/dictionaries";
import { getIssues } from "./issues-query";

export const REPORT_TYPES = ["receipts", "issues", "perishable", "stock"] as const;
export type ReportType = (typeof REPORT_TYPES)[number];

/** Sel laporan: teks, atau angka (diformat sesuai bahasa di tabel/CSV). */
export type Cell = string | number | null;
export type Report = { headers: string[]; numeric: boolean[]; rows: Cell[][] };

export async function buildReport(
  type: ReportType,
  from: string,
  to: string,
  t: Dict,
  locale: Locale,
): Promise<Report> {
  const db = await getDb();
  const start = startOfDayWib(from);
  const end = endOfDayWib(to);
  const dt = (d: Date | null) => (d ? formatDateTime(d, locale) : "");

  if (type === "receipts") {
    const { receipts, receiptLines, items, suppliers, users } = schema;
    const receiver = alias(users, "receiver");
    const verifier = alias(users, "verifier");
    const rows = await db
      .select({
        id: receipts.id,
        receivedAt: receipts.receivedAt,
        supplier: suppliers.name,
        item: items.name,
        category: items.category,
        unit: items.unit,
        qtyReceived: receiptLines.qtyReceived,
        qtyVerified: receiptLines.qtyVerified,
        lineNote: receiptLines.note,
        receiver: receiver.name,
        status: receipts.status,
        verifier: verifier.name,
        verifiedAt: receipts.verifiedAt,
        notes: receipts.notes,
        verifyNotes: receipts.verifyNotes,
      })
      .from(receiptLines)
      .innerJoin(receipts, eq(receipts.id, receiptLines.receiptId))
      .innerJoin(items, eq(items.id, receiptLines.itemId))
      .innerJoin(receiver, eq(receiver.id, receipts.receivedBy))
      .leftJoin(suppliers, eq(suppliers.id, receipts.supplierId))
      .leftJoin(verifier, eq(verifier.id, receipts.verifiedBy))
      .where(and(gte(receipts.receivedAt, start), lt(receipts.receivedAt, end)))
      .orderBy(desc(receipts.receivedAt), asc(receiptLines.id));
    return {
      headers: [
        t.reports.receiptNo,
        t.receipt.receivedAt,
        t.common.supplier,
        t.common.item,
        t.common.category,
        t.receipt.qtyReceived,
        t.receipt.qtyVerified,
        t.receipt.correction,
        t.common.unit,
        t.receipt.lineNote,
        t.receipt.receivedBy,
        t.common.status,
        t.receipt.verifiedBy,
        t.receipt.verifiedAt,
        t.common.notes,
        t.receipt.verifyNotes,
      ],
      numeric: [false, false, false, false, false, true, true, true],
      rows: rows.map((r) => [
        `#${r.id}`,
        dt(r.receivedAt),
        r.supplier ?? "",
        r.item,
        t.categories[r.category ?? "none"],
        r.qtyReceived,
        r.qtyVerified,
        r.qtyVerified === null ? null : Math.round((r.qtyVerified - r.qtyReceived) * 1000) / 1000,
        t.units[r.unit],
        r.lineNote ?? "",
        r.receiver,
        t.receiptStatus[r.status],
        r.verifier ?? "",
        dt(r.verifiedAt),
        r.notes ?? "",
        r.verifyNotes ?? "",
      ]),
    };
  }

  if (type === "issues") {
    const issues = await getIssues({ from: start, to: end, limit: 5000 });
    return {
      headers: [
        t.reports.issueNo,
        t.issue.takenAt,
        t.issue.takenBy,
        t.issue.purpose,
        t.common.item,
        t.common.qty,
        t.common.unit,
        t.receipt.lineNote,
        t.common.notes,
      ],
      numeric: [false, false, false, false, false, true],
      rows: issues.flatMap((i) =>
        i.lines.map((l) => [
          `#${i.id}`,
          dt(i.takenAt),
          i.takenBy,
          t.purposes[i.purpose],
          l.itemName,
          l.qty,
          t.units[l.unit],
          l.note ?? "",
          i.note ?? "",
        ]),
      ),
    };
  }

  if (type === "perishable") {
    const history = await getClosingHistory(db, 1000, { from, to });
    return {
      headers: [
        t.common.date,
        t.common.item,
        t.closing.carryIn,
        t.closing.received,
        t.closing.used,
        t.closing.waste,
        t.closing.leftover,
        t.common.unit,
        t.closing.wasteReason,
        t.closing.closedBy,
      ],
      numeric: [false, false, true, true, true, true, true],
      rows: history.flatMap((c) =>
        c.lines.map((l) => [
          formatDate(c.closingDate, locale),
          l.itemName,
          l.carryIn,
          l.received,
          l.used,
          l.waste,
          l.leftover,
          t.units[l.unit],
          l.wasteReason ?? "",
          c.closedBy,
        ]),
      ),
    };
  }

  const stock = (await getStockRows(db)).filter((s) => s.active);
  return {
    headers: [t.common.item, t.common.category, t.stock.current, t.stock.min, t.common.unit],
    numeric: [false, false, true, true],
    rows: stock.map((s) => [
      s.name,
      t.categories[s.category ?? "none"],
      s.stock,
      s.minStock,
      t.units[s.unit],
    ]),
  };
}

export function toCsv(report: Report, locale: Locale): string {
  // Excel berbahasa Indonesia memakai ";" sebagai pemisah kolom dan "," untuk desimal.
  const sep = locale === "id" ? ";" : ",";
  const cell = (v: Cell) => {
    if (v === null) return "";
    const s = typeof v === "number" ? (locale === "id" ? String(v).replace(".", ",") : String(v)) : v;
    return /[";,\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [report.headers, ...report.rows].map((r) => r.map(cell).join(sep));
  return "﻿" + lines.join("\r\n");
}

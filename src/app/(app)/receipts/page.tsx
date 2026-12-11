import { count, desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import Link from "next/link";
import { getDb, schema } from "@/db";
import { StatusBadge } from "@/components/status-badge";
import { requireUser } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { fmt } from "@/lib/i18n/dictionaries";
import { getDict } from "@/lib/i18n/server";

const { receipts, receiptLines, suppliers, users } = schema;

export default async function ReceiptsPage({ searchParams }: PageProps<"/receipts">) {
  await requireUser();
  const { t, locale } = await getDict();
  const { status } = await searchParams;
  const filter = status === "pending" || status === "verified" ? status : null;

  const receiver = alias(users, "receiver");
  const db = await getDb();
  const rows = await db
    .select({
      id: receipts.id,
      receivedAt: receipts.receivedAt,
      status: receipts.status,
      supplier: suppliers.name,
      receiver: receiver.name,
      lineCount: count(receiptLines.id),
    })
    .from(receipts)
    .leftJoin(suppliers, eq(suppliers.id, receipts.supplierId))
    .innerJoin(receiver, eq(receiver.id, receipts.receivedBy))
    .leftJoin(receiptLines, eq(receiptLines.receiptId, receipts.id))
    .where(filter ? eq(receipts.status, filter) : undefined)
    .groupBy(receipts.id, suppliers.name, receiver.name)
    .orderBy(desc(receipts.receivedAt))
    .limit(100);

  const tabs = [
    { key: null, label: t.common.all },
    { key: "pending", label: t.receiptStatus.pending },
    { key: "verified", label: t.receiptStatus.verified },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="page-title">{t.receipt.list}</h1>
        <Link href="/receipts/new" className="btn btn-primary">
          + {t.receipt.new}
        </Link>
      </div>
      <div className="flex flex-wrap gap-2 text-sm">
        {tabs.map((tab) => (
          <Link
            key={tab.label}
            href={tab.key ? `/receipts?status=${tab.key}` : "/receipts"}
            className={`rounded-full border px-3 py-1 ${
              filter === tab.key ? "border-emerald-700 bg-emerald-50 text-emerald-800" : "border-stone-300"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>
      <div className="card overflow-x-auto p-0">
        {rows.length === 0 ? (
          <p className="p-4 text-sm text-stone-500">{t.common.noData}</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>{t.receipt.receivedAt}</th>
                <th>{t.common.supplier}</th>
                <th>{t.common.items}</th>
                <th>{t.receipt.receivedBy}</th>
                <th>{t.common.status}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-stone-50">
                  <td>
                    <Link href={`/receipts/${r.id}`} className="font-medium text-emerald-700 hover:underline">
                      #{r.id}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap">{formatDateTime(r.receivedAt, locale)}</td>
                  <td>{r.supplier ?? "—"}</td>
                  <td>{fmt(t.receipt.lineCount, { n: r.lineCount })}</td>
                  <td>{r.receiver}</td>
                  <td>
                    <StatusBadge status={r.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

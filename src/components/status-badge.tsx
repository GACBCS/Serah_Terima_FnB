"use client";

import { useI18n } from "@/lib/i18n/client";

export function StatusBadge({ status }: { status: "pending" | "verified" }) {
  const { t } = useI18n();
  return (
    <span
      className={`badge whitespace-nowrap ${
        status === "verified" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
      }`}
    >
      {t.receiptStatus[status]}
    </span>
  );
}

export function CategoryBadge({ category }: { category: "perishable" | "grocery" | null }) {
  const { t } = useI18n();
  const cls =
    category === "perishable"
      ? "bg-sky-100 text-sky-800"
      : category === "grocery"
        ? "bg-violet-100 text-violet-800"
        : "bg-amber-100 text-amber-800";
  return (
    <span className={`badge whitespace-nowrap ${cls}`}>{t.categories[category ?? "none"]}</span>
  );
}

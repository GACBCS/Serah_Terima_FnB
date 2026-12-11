import { ReceiptForm } from "@/components/receipt-form";
import { requireUser } from "@/lib/auth";
import { getItemOptions, getSupplierOptions } from "@/lib/data";
import { nowWibLocalInput } from "@/lib/format";
import { getDict } from "@/lib/i18n/server";

export default async function NewReceiptPage() {
  await requireUser();
  const { t } = await getDict();
  const [items, suppliers] = await Promise.all([getItemOptions(), getSupplierOptions()]);
  return (
    <div className="space-y-4">
      <h1 className="page-title">{t.receipt.new}</h1>
      <ReceiptForm items={items} suppliers={suppliers} defaultReceivedAt={nowWibLocalInput()} />
    </div>
  );
}

import { IssueForm } from "@/components/issue-form";
import { requireUser } from "@/lib/auth";
import { getItemOptions } from "@/lib/data";
import { nowWibLocalInput } from "@/lib/format";
import { getDict } from "@/lib/i18n/server";

export default async function NewIssuePage() {
  await requireUser();
  const { t } = await getDict();
  // Perishable dicatat lewat Tutup Harian, jadi tidak muncul di sini.
  const items = (await getItemOptions()).filter((i) => i.category !== "perishable");
  return (
    <div className="space-y-4">
      <h1 className="page-title">{t.issue.new}</h1>
      <IssueForm items={items} defaultTakenAt={nowWibLocalInput()} />
    </div>
  );
}

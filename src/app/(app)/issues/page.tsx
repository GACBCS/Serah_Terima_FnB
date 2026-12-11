import Link from "next/link";
import { IssueCard } from "@/components/issue-card";
import { requireUser } from "@/lib/auth";
import { getDict } from "@/lib/i18n/server";
import { getIssues } from "@/lib/issues-query";

export default async function IssuesPage({ searchParams }: PageProps<"/issues">) {
  await requireUser();
  const { t, locale } = await getDict();
  const created = Number((await searchParams).created);
  const issues = await getIssues({ limit: 50 });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="page-title">{t.issue.list}</h1>
        <Link href="/issues/new" className="btn btn-primary">
          + {t.issue.new}
        </Link>
      </div>
      {created > 0 && <p className="alert-success">{t.common.saved}</p>}
      {issues.length === 0 && <p className="text-sm text-stone-500">{t.common.noData}</p>}
      {issues.map((issue) => (
        <IssueCard key={issue.id} issue={issue} t={t} locale={locale} highlight={issue.id === created} />
      ))}
    </div>
  );
}

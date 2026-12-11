import Link from "next/link";
import { notFound } from "next/navigation";
import { IssueCard } from "@/components/issue-card";
import { PhotoGallery } from "@/components/photo-picker";
import { requireUser } from "@/lib/auth";
import { getPhotos } from "@/lib/data";
import { getDict } from "@/lib/i18n/server";
import { getIssues } from "@/lib/issues-query";

export default async function IssueDetailPage({ params }: PageProps<"/issues/[id]">) {
  await requireUser();
  const { t, locale } = await getDict();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [[issue], photos] = await Promise.all([getIssues({ id }), getPhotos("issue", id)]);
  if (!issue) notFound();

  return (
    <div className="space-y-4">
      <Link href="/issues" className="text-sm text-stone-500 hover:underline">
        ← {t.common.back}
      </Link>
      <IssueCard issue={issue} t={t} locale={locale} link={false} />
      <div className="card space-y-2">
        <h2 className="font-semibold">{t.common.photos}</h2>
        <PhotoGallery photos={photos} />
      </div>
    </div>
  );
}

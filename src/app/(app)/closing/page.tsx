import { getDb } from "@/db";
import { CancelClosingButton, ClosingForm } from "@/components/closing-form";
import { ClosingTable } from "@/components/closing-history";
import { requireUser } from "@/lib/auth";
import { getClosingCandidates, getClosingHistory } from "@/lib/closing";
import { todayWib } from "@/lib/format";
import { getDict } from "@/lib/i18n/server";
import { isSupervisor } from "@/lib/roles";

export default async function ClosingPage() {
  const user = await requireUser();
  const { t, locale } = await getDict();
  const db = await getDb();
  const [candidates, history] = await Promise.all([
    getClosingCandidates(db),
    getClosingHistory(db, 14),
  ]);
  const today = todayWib();
  const closedToday = history[0]?.closingDate === today;

  return (
    <div className="space-y-5">
      <h1 className="page-title">{t.closing.title}</h1>

      {closedToday ? (
        <p className="alert-success">{t.closing.alreadyClosed}</p>
      ) : candidates.length === 0 ? (
        <p className="card text-sm text-stone-500">{t.closing.nothing}</p>
      ) : (
        <ClosingForm candidates={candidates} defaultDate={today} />
      )}

      <h2 className="text-lg font-semibold">{t.closing.history}</h2>
      {history.length === 0 && <p className="text-sm text-stone-500">{t.common.noData}</p>}
      {history.map((c, i) => (
        <div key={c.id} className="card space-y-3">
          <ClosingTable closing={c} t={t} locale={locale} />
          {i === 0 && isSupervisor(user.role) && <CancelClosingButton closingId={c.id} />}
        </div>
      ))}
    </div>
  );
}

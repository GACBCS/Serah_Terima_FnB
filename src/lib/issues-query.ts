import "server-only";
import { and, asc, desc, eq, gte, inArray, lt, type SQL } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { Purpose, Unit } from "@/db/schema";

export type IssueWithLines = {
  id: number;
  takenAt: Date;
  purpose: Purpose;
  note: string | null;
  takenBy: string;
  lines: { itemName: string; unit: Unit; qty: number; note: string | null }[];
};

export async function getIssues(opts: {
  id?: number;
  from?: Date;
  to?: Date;
  limit?: number;
}): Promise<IssueWithLines[]> {
  const db = await getDb();
  const { issues, issueLines, items, users } = schema;
  const where: SQL[] = [];
  if (opts.id) where.push(eq(issues.id, opts.id));
  if (opts.from) where.push(gte(issues.takenAt, opts.from));
  if (opts.to) where.push(lt(issues.takenAt, opts.to));

  const heads = await db
    .select({
      id: issues.id,
      takenAt: issues.takenAt,
      purpose: issues.purpose,
      note: issues.note,
      takenBy: users.name,
    })
    .from(issues)
    .innerJoin(users, eq(users.id, issues.takenBy))
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(issues.takenAt))
    .limit(opts.limit ?? 1000);
  if (heads.length === 0) return [];

  const lines = await db
    .select({
      issueId: issueLines.issueId,
      itemName: items.name,
      unit: items.unit,
      qty: issueLines.qty,
      note: issueLines.note,
    })
    .from(issueLines)
    .innerJoin(items, eq(items.id, issueLines.itemId))
    .where(
      inArray(
        issueLines.issueId,
        heads.map((h) => h.id),
      ),
    )
    .orderBy(asc(issueLines.id));

  return heads.map((h) => ({
    ...h,
    lines: lines
      .filter((l) => l.issueId === h.id)
      .map(({ itemName, unit, qty, note }) => ({ itemName, unit, qty, note })),
  }));
}

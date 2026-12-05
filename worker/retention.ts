import type { Env } from "./lead.ts";
// Gallring enligt integritetspolicyn: förfrågningar sparas i 12 månader.
export const RETENTION_MONTHS = 12;
export async function purgeOldLeads(db: NonNullable<Env["DB"]>, now = new Date()): Promise<number> {
  const cutoff = new Date(now); cutoff.setUTCMonth(cutoff.getUTCMonth() - RETENTION_MONTHS);
  const r = await db.prepare("DELETE FROM leads WHERE created_at < ?").bind(cutoff.toISOString()).run();
  return (r as { meta?: { changes?: number } }).meta?.changes ?? 0;
}

// Nytt försök för förfrågningar som inte kunde aviseras (senaste 7 dygnen).
import { notifyLead, type EmailBinding, type LeadRow } from "./notify.ts";
export async function retryNotifications(db: NonNullable<Env["DB"]>, email: EmailBinding, to: string, from: string, now = new Date()): Promise<number> {
  const since = new Date(now.getTime() - 7 * 864e5).toISOString();
  const q = db.prepare("SELECT * FROM leads WHERE notified = 0 AND created_at >= ? ORDER BY created_at LIMIT 20").bind(since) as unknown as { all<T>(): Promise<{ results: T[] }> };
  const { results } = await q.all<LeadRow>(); let n = 0;
  for (const l of results) if (await notifyLead(email, l, to, from)) { await db.prepare("UPDATE leads SET notified = 1 WHERE id = ?").bind(l.id).run(); n++; }
  return n;
}

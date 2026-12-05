import type { Env } from "./lead.ts";
// Gallring enligt integritetspolicyn: förfrågningar sparas i 12 månader.
export const RETENTION_MONTHS = 12;
export async function purgeOldLeads(db: NonNullable<Env["DB"]>, now = new Date()): Promise<number> {
  const cutoff = new Date(now); cutoff.setUTCMonth(cutoff.getUTCMonth() - RETENTION_MONTHS);
  const r = await db.prepare("DELETE FROM leads WHERE created_at < ?").bind(cutoff.toISOString()).run();
  return (r as { meta?: { changes?: number } }).meta?.changes ?? 0;
}

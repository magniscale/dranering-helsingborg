import { test } from "node:test";
import assert from "node:assert/strict";
import { purgeOldLeads, RETENTION_MONTHS } from "../worker/retention.ts";

test("gallring raderar förfrågningar äldre än 12 månader", async () => {
  let sql = "", arg = "";
  const db = { prepare: (s: string) => ({ bind: (a: string) => { sql = s; arg = a; return { run: async () => ({ meta: { changes: 3 } }) }; } }) } as any;
  const n = await purgeOldLeads(db, new Date("2026-12-05T03:17:00Z"));
  assert.equal(RETENTION_MONTHS, 12);
  assert.equal(n, 3);
  assert.match(sql, /DELETE FROM leads WHERE created_at < \?/);
  assert.equal(arg, "2025-12-05T03:17:00.000Z");
});

import test from "node:test";
import assert from "node:assert/strict";
import { handleLead, type Env } from "../worker/lead.ts";
import worker from "../worker/index.ts";

class FakeDB {
  rows = new Map<string, Record<string, unknown>>(); failInsert = false;
  prepare(q: string) {
    return { bind: (...a: unknown[]) => ({
      first: async () => (q.startsWith("SELECT") ? (this.rows.has(a[0] as string) ? { id: a[0] } : null) : null),
      run: async () => {
        if (q.startsWith("INSERT")) { if (this.failInsert) throw new Error("db"); if (!this.rows.has(a[0] as string)) this.rows.set(a[0] as string, { notified: 0 }); }
        if (q.startsWith("UPDATE")) { this.rows.get(a[0] as string)!.notified = 1; }
        return { success: true };
      } }) };
  }
}
const good = { service: "dranering", area: "Råå", propertyType: "villa", description: "Fuktiga väggar i källaren efter regn", name: "Test Testsson", phone: "070-123 45 67", email: "", consent: true, website: "", turnstileToken: "tok", idempotencyKey: "abcdefghijklmnop1234" };
const mkEnv = (o: Partial<Env> = {}): Env => ({ ASSETS: { fetch: async () => new Response("asset") }, DB: new FakeDB() as never, TURNSTILE_SECRET_KEY: "s", ALLOWED_ORIGINS: "https://example.test", ALLOWED_SERVICES: "dranering,dagvatten", ...o });
const req = (body: unknown, h: Record<string, string> = {}, method = "POST") => new Request("https://example.test/api/lead", { method, headers: { "content-type": "application/json", origin: "https://example.test", ...h }, body: method === "POST" ? JSON.stringify(body) : undefined });
const okTurnstile = (async () => new Response(JSON.stringify({ success: true }))) as unknown as typeof fetch;
const badTurnstile = (async () => new Response(JSON.stringify({ success: false }))) as unknown as typeof fetch;

test("giltig lead lagras och ger 201 utan bokningsbekräftelse", async () => {
  const env = mkEnv(); const r = await handleLead(req(good), env, okTurnstile);
  assert.equal(r.status, 201); const j = await r.json() as { message: string };
  assert.match(j.message, /inte en bokad tid/); assert.equal((env.DB as unknown as FakeDB).rows.size, 1);
  assert.equal(r.headers.get("cache-control"), "no-store");
});
test("dubbelklick (samma idempotensnyckel) ger en rad", async () => {
  const env = mkEnv(); await handleLead(req(good), env, okTurnstile); await handleLead(req(good), env, okTurnstile);
  assert.equal((env.DB as unknown as FakeDB).rows.size, 1);
});
test("ogiltiga värden avvisas på servern (422)", async () => {
  for (const bad of [{ ...good, service: "x" }, { ...good, phone: "", email: "" }, { ...good, name: "" }, { ...good, consent: false }, { ...good, email: "a@", phone: "" }, { ...good, description: "personnr 19900101-1234 hej" }]) {
    const r = await handleLead(req(bad), mkEnv(), okTurnstile); assert.equal(r.status, 422);
  }
});
test("honeypot lagrar inte", async () => {
  const env = mkEnv(); const r = await handleLead(req({ ...good, website: "http://spam" }), env, okTurnstile);
  assert.equal(r.status, 422); assert.equal((env.DB as unknown as FakeDB).rows.size, 0);
});
test("Turnstile valideras server-side; fel token avvisas", async () => {
  const env = mkEnv(); assert.equal((await handleLead(req(good), env, badTurnstile)).status, 422);
  assert.equal((await handleLead(req({ ...good, turnstileToken: "" }), env, okTurnstile)).status, 422);
  assert.equal((env.DB as unknown as FakeDB).rows.size, 0);
});
test("rate limit ger 429", async () => {
  const env = mkEnv({ LEAD_LIMITER: { limit: async () => ({ success: false }) } });
  assert.equal((await handleLead(req(good), env, okTurnstile)).status, 429);
});
test("fel origin, fel metod, fel content-type, för stor payload", async () => {
  assert.equal((await handleLead(req(good, { origin: "https://evil.test" }), mkEnv(), okTurnstile)).status, 403);
  assert.equal((await handleLead(req(good, {}, "GET"), mkEnv(), okTurnstile)).status, 405);
  assert.equal((await handleLead(req(good, { "content-type": "text/plain" }), mkEnv(), okTurnstile)).status, 415);
  assert.equal((await handleLead(req({ ...good, description: "x".repeat(9000) }), mkEnv(), okTurnstile)).status, 413);
});
test("lagringsfel ger 503, aldrig falskt success", async () => {
  const db = new FakeDB(); db.failInsert = true;
  assert.equal((await handleLead(req(good), mkEnv({ DB: db as never }), okTurnstile)).status, 503);
  assert.equal((await handleLead(req(good), mkEnv({ DB: undefined }), okTurnstile)).status, 503);
});
test("aviseringsfel tappar inte lagrad lead", async () => {
  const env = mkEnv({ NOTIFY_WEBHOOK_URL: "https://notify.test" });
  const f = (async (u: string) => { if (String(u).includes("turnstile")) return new Response(JSON.stringify({ success: true })); throw new Error("down"); }) as unknown as typeof fetch;
  const r = await handleLead(req(good), env, f);
  assert.equal(r.status, 201); const row = [...(env.DB as unknown as FakeDB).rows.values()][0]; assert.equal(row.notified, 0);
});
test("routing: okänd API-route 404, assets går till ASSETS", async () => {
  const env = mkEnv();
  assert.equal((await worker.fetch(new Request("https://example.test/api/nope"), env)).status, 404);
  assert.equal(await (await worker.fetch(new Request("https://example.test/"), env)).text(), "asset");
  assert.equal((await worker.fetch(new Request("https://example.test/api/lead"), env)).status, 405);
});
test("e-postavisering skickas och markerar lead som aviserad", async () => {
  const sent: any[] = [];
  const env = mkEnv({ EMAIL: { send: async (m: any) => { sent.push(m); return { messageId: "m1" }; } } as never, NOTIFY_TO: "agare@example.test", NOTIFY_FROM: "forfragan@example.test" });
  const r = await handleLead(req(good), env, okTurnstile);
  assert.equal(r.status, 201); assert.equal(sent.length, 1);
  assert.equal(sent[0].to, "agare@example.test"); assert.match(sent[0].subject, /Ny förfrågan/); assert.ok(sent[0].text.includes(good.description));
  const row = [...(env.DB as unknown as FakeDB).rows.values()][0]; assert.equal(row.notified, 1);
});
test("misslyckat e-postutskick ger ändå 201 och notified = 0", async () => {
  const env = mkEnv({ EMAIL: { send: async () => { throw Object.assign(new Error("x"), { code: "E_DELIVERY_FAILED" }); } } as never, NOTIFY_TO: "a@example.test", NOTIFY_FROM: "b@example.test" });
  const r = await handleLead(req(good), env, okTurnstile);
  assert.equal(r.status, 201); const row = [...(env.DB as unknown as FakeDB).rows.values()][0]; assert.equal(row.notified, 0);
});
test("e-posttexten escapar HTML", async () => {
  const { buildLeadEmail } = await import("../worker/notify.ts");
  const m = buildLeadEmail({ id: "abc", created_at: "2026-12-05", service: "dranering", area: "Råå", property_type: "villa", description: "<script>x</script>", contact_pref: "valfritt", name: "A & B" }, "t@x.se", "f@x.se");
  assert.ok(!m.html.includes("<script>")); assert.ok(m.html.includes("A &amp; B"));
});

import { normalize, validate } from "./validate.ts";
import { notifyLead, type EmailBinding } from "./notify.ts";

export interface Env {
  ASSETS: { fetch(r: Request): Promise<Response> };
  DB?: D1Like;
  LEAD_LIMITER?: { limit(o: { key: string }): Promise<{ success: boolean }> };
  TURNSTILE_SECRET_KEY?: string;
  ALLOWED_ORIGINS?: string;      // kommaseparerad, t.ex. https://xn--drneringhelsingborg-hwb.se (dräneringhelsingborg.se)
  ALLOWED_SERVICES?: string;     // kommaseparerad lista med tjänst-slugs
  NOTIFY_WEBHOOK_URL?: string;   // valfri webhook
  EMAIL?: EmailBinding;          // Cloudflare Email Service (send_email)
  NOTIFY_TO?: string;            // mottagare av aviseringar
  NOTIFY_FROM?: string;          // avsändare på domänen som är onboardad i Email Service
  HASH_SALT?: string;
}
export interface D1Like {
  prepare(q: string): { bind(...a: unknown[]): { run(): Promise<{ success: boolean; meta?: { changes?: number } }>; first<T = unknown>(): Promise<T | null> } };
}
const MAX_BYTES = 8 * 1024;
const json = (status: number, body: unknown, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra } });

export function originAllowed(req: Request, env: Env): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const allowed = (env.ALLOWED_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return allowed.includes(origin) || origin === new URL(req.url).origin;
}

async function sha256(s: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function verifyTurnstile(token: string, ip: string, env: Env, fetchFn: typeof fetch): Promise<boolean> {
  if (!env.TURNSTILE_SECRET_KEY || !token) return false;
  const body = new FormData();
  body.set("secret", env.TURNSTILE_SECRET_KEY); body.set("response", token); if (ip) body.set("remoteip", ip);
  try {
    const r = await fetchFn("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    const j = (await r.json()) as { success?: boolean };
    return j.success === true;
  } catch { return false; }
}

export async function handleLead(req: Request, env: Env, fetchFn: typeof fetch = fetch): Promise<Response> {
  if (req.method !== "POST") return json(405, { error: "method_not_allowed" }, { allow: "POST" });
  if (!originAllowed(req, env)) return json(403, { error: "origin_not_allowed" });
  const ct = req.headers.get("content-type") ?? "";
  if (!/^(application\/json|application\/x-www-form-urlencoded|multipart\/form-data)/i.test(ct)) return json(415, { error: "unsupported_media_type" });
  const len = Number(req.headers.get("content-length") ?? "0");
  if (len > MAX_BYTES) return json(413, { error: "payload_too_large" });
  const text = await req.text();
  if (new TextEncoder().encode(text).length > MAX_BYTES) return json(413, { error: "payload_too_large" });

  let raw: Record<string, unknown>;
  try {
    if (/json/i.test(ct)) raw = JSON.parse(text);
    else raw = Object.fromEntries(new URLSearchParams(text));
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) throw new Error();
  } catch { return json(400, { error: "bad_request" }); }

  const ip = req.headers.get("cf-connecting-ip") ?? "";
  if (env.LEAD_LIMITER) {
    const { success } = await env.LEAD_LIMITER.limit({ key: ip || "unknown" });
    if (!success) return json(429, { error: "rate_limited", message: "För många förfrågningar. Försök igen om en stund." }, { "retry-after": "60" });
  }

  const lead = normalize(raw);
  // Honeypot: ge ett neutralt svar utan att lagra.
  if (lead.website) return json(422, { error: "rejected", message: "Förfrågan kunde inte skickas. Försök igen eller mejla draneringhelsingborg@magniscale.se." });

  const services = (env.ALLOWED_SERVICES ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const errors = validate(lead, services);
  if (Object.keys(errors).length) return json(422, { error: "validation_failed", fields: errors });

  if (!(await verifyTurnstile(lead.turnstileToken, ip, env, fetchFn)))
    return json(422, { error: "turnstile_failed", message: "Spamskyddet kunde inte verifieras. Ladda om sidan och försök igen." });

  if (!env.DB) return json(503, { error: "storage_unavailable", message: "Vi kan inte ta emot förfrågan just nu. Försök igen senare eller mejla draneringhelsingborg@magniscale.se." });

  const id = await sha256(`${env.HASH_SALT ?? ""}|${lead.idempotencyKey}`).then((h) => h.slice(0, 24));
  try {
    const existing = await env.DB.prepare("SELECT id FROM leads WHERE id = ?").bind(id).first<{ id: string }>();
    if (!existing) {
      const res = await env.DB.prepare(
        `INSERT OR IGNORE INTO leads (id, created_at, service, area, property_type, description, contact_pref, name, phone, email, preferred_time, notified)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      ).bind(id, new Date().toISOString(), lead.service, lead.area, lead.propertyType, lead.description, lead.contactPref, lead.name, lead.phone, lead.email, lead.preferredTime).run();
      if (!res.success) throw new Error("insert_failed");
      if (env.EMAIL && env.NOTIFY_TO && env.NOTIFY_FROM) {
        const ok = await notifyLead(env.EMAIL, { id, created_at: new Date().toISOString(), service: lead.service, area: lead.area, property_type: lead.propertyType, description: lead.description, contact_pref: lead.contactPref, name: lead.name, phone: lead.phone, email: lead.email, preferred_time: lead.preferredTime }, env.NOTIFY_TO, env.NOTIFY_FROM);
        if (ok) await env.DB.prepare("UPDATE leads SET notified = 1 WHERE id = ?").bind(id).run().catch(() => {});
      } else if (env.NOTIFY_WEBHOOK_URL) {
        // Misslyckad avisering får aldrig förlora eller ångra en lagrad lead.
        try {
          const r = await fetchFn(env.NOTIFY_WEBHOOK_URL, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, service: lead.service, area: lead.area }) });
          if (r.ok) await env.DB.prepare("UPDATE leads SET notified = 1 WHERE id = ?").bind(id).run();
        } catch { /* notified förblir 0 och kan skickas om */ }
      }
    }
  } catch {
    console.error(JSON.stringify({ event: "lead_store_failed" })); // ingen PII i loggen
    return json(503, { error: "storage_failed", message: "Förfrågan sparades inte. Försök igen eller mejla draneringhelsingborg@magniscale.se." });
  }
  return json(201, { id, status: "received", message: "Vi har tagit emot din förfrågan. Detta är inte en bokad tid; vi återkommer för att avtala tid." });
}

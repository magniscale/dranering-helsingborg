const f = document.getElementById("lead") as HTMLFormElement; const st = document.getElementById("status")!; const btn = document.getElementById("send") as HTMLButtonElement;
const q = new URLSearchParams(location.search); const ok = new Set([...(f.service as HTMLSelectElement).options].map((o) => o.value));
const t = q.get("tjanster") ?? q.get("tjanst"); if (t && ok.has(t)) (f.service as HTMLSelectElement).value = t; // endast allowlist
const o = q.get("ort"); if (o && /^[\p{L}0-9 /\-]{2,40}$/u.test(o)) (f.area as HTMLInputElement).value = o;
const KEY = "lead-draft"; try { const d = JSON.parse(sessionStorage.getItem(KEY) ?? "{}"); for (const [k, v] of Object.entries(d)) { const el = f.elements.namedItem(k) as HTMLInputElement | null; if (el && !el.value && typeof v === "string") el.value = v; } } catch {}
f.addEventListener("input", () => { try { const d: Record<string, string> = {}; for (const el of f.elements) { const e = el as HTMLInputElement; if (e.name && e.type !== "checkbox" && e.name !== "website") d[e.name] = e.value; } sessionStorage.setItem(KEY, JSON.stringify(d)); } catch {} });
let key = crypto.randomUUID().replace(/-/g, ""); // samma nyckel vid retry/dubbelklick
f.addEventListener("submit", async (e) => {
  e.preventDefault(); f.querySelectorAll(".err").forEach((n) => n.remove()); btn.disabled = true; st.textContent = "Skickar…";
  const fd = Object.fromEntries(new FormData(f)) as Record<string, unknown>; fd.consent = (f.consent as unknown as HTMLInputElement).checked; fd.idempotencyKey = key;
  try {
    const r = await fetch("/api/lead", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(fd), signal: AbortSignal.timeout(15000) });
    const j = (await r.json().catch(() => ({}))) as { message?: string; fields?: Record<string, string> };
    if (r.status === 201) { try { sessionStorage.removeItem(KEY); } catch {} location.href = "/tack/"; return; }
    if (r.status === 422 && j.fields) { for (const [k, m] of Object.entries(j.fields)) { const el = f.elements.namedItem(k === "contact" ? "phone" : k) as HTMLElement | null; const p = document.createElement("p"); p.className = "err"; p.textContent = m; el?.after(p); if (el && !f.querySelector(":focus")) el.focus(); } st.textContent = "Rätta de markerade fälten."; }
    else st.textContent = j.message ?? (r.status === 429 ? "För många försök. Vänta en minut." : "Något gick fel. Försök igen eller kontakta oss per telefon.");
    (window as any).turnstile?.reset?.();
  } catch { st.textContent = "Förfrågan nådde inte fram. Försök igen (du skickar inte dubbelt) eller kontakta oss per telefon."; }
  finally { btn.disabled = false; }
});

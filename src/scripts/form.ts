// Bokningsformulär i två steg (guiden s. 8 och 25). Utan JS visas båda stegen och formuläret fungerar ändå.
const f = document.getElementById("lead") as HTMLFormElement;
const st = document.getElementById("status")!;
const btn = document.getElementById("send") as HTMLButtonElement;
const next = document.getElementById("next") as HTMLButtonElement;
const back = document.getElementById("back") as HTMLButtonElement;
const nav = document.getElementById("stepnav")!;
const alertBox = document.getElementById("alert")!, alertText = document.getElementById("alert-text")!;
const el = (n: string) => f.elements.namedItem(n) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null;

// Förifyllning från undersidor – endast tillåtna värden.
const q = new URLSearchParams(location.search); const ok = new Set([...(el("service") as HTMLSelectElement).options].map((o) => o.value));
const t = q.get("tjanster") ?? q.get("tjanst"); if (t && ok.has(t)) el("service")!.value = t;
const o = q.get("ort"); if (o && /^[\p{L}0-9 /\-]{2,40}$/u.test(o)) el("area")!.value = o;

// Behåll ifyllda värden vid bakåt, omladdning eller avbruten anslutning.
const KEY = "lead-draft";
try { const d = JSON.parse(sessionStorage.getItem(KEY) ?? "{}"); for (const [k, v] of Object.entries(d)) { const e = el(k); if (e && !e.value && typeof v === "string") e.value = v; } } catch {}
f.addEventListener("input", () => { try { const d: Record<string, string> = {}; for (const x of f.elements) { const e = x as HTMLInputElement; if (e.name && e.type !== "checkbox" && e.name !== "website" && !e.name.startsWith("cf-")) d[e.name] = e.value; } sessionStorage.setItem(KEY, JSON.stringify(d)); } catch {} });

// Fältfel: textförklaring + markerad ram.
function clearErr(e: Element) { e.removeAttribute("aria-invalid"); const id = e.id + "-err"; document.getElementById(id)?.remove(); const d = (e.getAttribute("aria-describedby") ?? "").split(" ").filter((x) => x && x !== id); d.length ? e.setAttribute("aria-describedby", d.join(" ")) : e.removeAttribute("aria-describedby"); }
function setErr(name: string, msg: string) {
  const e = el(name === "contact" ? "phone" : name); if (!e) return null; clearErr(e);
  const p = document.createElement("p"); p.className = "err"; p.id = e.id + "-err"; p.textContent = msg;
  (e.type === "checkbox" ? e.closest("label")! : e).after(p);
  e.setAttribute("aria-invalid", "true"); e.setAttribute("aria-describedby", [e.getAttribute("aria-describedby"), p.id].filter(Boolean).join(" "));
  return e;
}
f.addEventListener("input", (ev) => { const e = ev.target as Element; if (e.getAttribute("aria-invalid")) clearErr(e); });
f.addEventListener("change", (ev) => { const e = ev.target as Element; if (e.getAttribute("aria-invalid")) clearErr(e); });

// Klientkontroll av steg 1 (samma regler som servern).
function checkStep1() {
  const errs: [string, string][] = [];
  if ((el("area")!.value.trim()).length < 2) errs.push(["area", "Ange ort eller postnummer."]);
  const d = el("description")!.value.trim();
  if (d.length < 10) errs.push(["description", "Beskriv kort vad du har märkt (minst 10 tecken)."]);
  else if (/\b\d{6,8}[-+]?\d{4}\b/.test(d)) errs.push(["description", "Skriv inte personnummer i beskrivningen."]);
  let first: HTMLElement | null = null; for (const [n, m] of errs) { const e = setErr(n, m); first ??= e; }
  first?.focus(); return errs.length === 0;
}

// Stegvisning (endast med JS).
const steps = [...nav.querySelectorAll("li")];
function show(n: 1 | 2, focus = true) {
  f.classList.toggle("s2", n === 2); steps.forEach((li) => li.dataset.step === String(n) ? li.setAttribute("aria-current", "step") : li.removeAttribute("aria-current"));
  if (focus) (n === 1 ? el("service") : el("name"))?.focus();
}
show(1, false);
next.addEventListener("click", () => { if (checkStep1()) show(2); });
back.addEventListener("click", () => show(1));

// Skicka. Samma idempotensnyckel vid nytt försök, så dubbelklick ger en förfrågan.
const key = crypto.randomUUID().replace(/-/g, "");
function fail(msg: string) { alertText.textContent = msg; alertBox.hidden = false; alertBox.focus(); }
document.getElementById("retry")!.addEventListener("click", () => { alertBox.hidden = true; f.requestSubmit(); });
f.addEventListener("submit", async (e) => {
  e.preventDefault(); alertBox.hidden = true; f.querySelectorAll("[aria-invalid]").forEach(clearErr);
  if (!checkStep1()) { show(1, false); checkStep1(); return; }
  const errs: [string, string][] = [];
  if (el("name")!.value.trim().length < 2) errs.push(["name", "Ange ditt namn."]);
  const ph = el("phone")!.value.trim(), em = el("email")!.value.trim();
  if (!ph && !em) errs.push(["contact", "Ange telefonnummer eller e-postadress."]);
  else if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) errs.push(["email", "Ange en fullständig e-postadress."]);
  if (!(el("consent") as HTMLInputElement).checked) errs.push(["consent", "Du behöver godkänna hanteringen av dina uppgifter."]);
  if (errs.length) { let first: HTMLElement | null = null; for (const [n, m] of errs) { const x = setErr(n, m); first ??= x; } first?.focus(); st.textContent = "Rätta de markerade fälten."; return; }
  btn.disabled = true; const label = btn.textContent; btn.textContent = "Skickar …"; st.textContent = "Skickar …";
  const fd = Object.fromEntries(new FormData(f)) as Record<string, unknown>; fd.consent = (el("consent") as HTMLInputElement).checked; fd.idempotencyKey = key;
  try {
    const r = await fetch("/api/lead", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(fd), signal: AbortSignal.timeout(15000) });
    const j = (await r.json().catch(() => ({}))) as { message?: string; fields?: Record<string, string> };
    if (r.status === 201) { try { sessionStorage.removeItem(KEY); } catch {} st.textContent = "Förfrågan är mottagen."; location.href = "/tack/"; return; }
    if (r.status === 422 && j.fields) {
      const names = Object.keys(j.fields); const inStep1 = names.some((n) => ["service", "area", "propertyType", "description"].includes(n));
      if (inStep1) show(1, false);
      let first: HTMLElement | null = null; for (const [n, m] of Object.entries(j.fields)) { const x = setErr(n, m); first ??= x; } first?.focus();
      st.textContent = "Rätta de markerade fälten.";
    } else fail(j.message ?? (r.status === 429 ? "För många försök. Vänta en minut och försök igen. Dina svar finns kvar." : "Dina svar finns kvar. Försök igen om en stund."));
    (window as any).turnstile?.reset?.();
  } catch { fail("Dina svar finns kvar. Kontrollera anslutningen och försök igen. Du skickar inte dubbelt."); }
  finally { btn.disabled = false; btn.textContent = label; if (st.textContent === "Skickar …") st.textContent = ""; }
});

export {};

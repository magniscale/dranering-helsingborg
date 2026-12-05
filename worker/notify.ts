// E-postavisering av nya förfrågningar via Cloudflare Email Service (send_email-binding).
// En misslyckad avisering får aldrig förlora en lagrad förfrågan: notified förblir 0 och nattkörningen försöker igen.
export interface EmailBinding { send(m: { to: string; from: { email: string; name: string } | string; subject: string; text: string; html?: string; replyTo?: string }): Promise<{ messageId: string }> }
export interface LeadRow { id: string; created_at: string; service: string; area: string; property_type: string; description: string; contact_pref: string; name: string; phone?: string | null; email?: string | null; preferred_time?: string | null }

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function buildLeadEmail(l: LeadRow, to: string, from: string) {
  const rows: [string, string][] = [
    ["Tjänst", l.service], ["Ort/postnummer", l.area], ["Fastighetstyp", l.property_type], ["Namn", l.name],
    ["Telefon", l.phone || "–"], ["E-post", l.email || "–"], ["Vill bli kontaktad via", l.contact_pref], ["Önskad tid", l.preferred_time || "–"],
    ["Mottagen", l.created_at], ["Förfrågnings-id", l.id.slice(0, 12)],
  ];
  const text = `Ny förfrågan om hembesök – svara inom 48 timmar.\n\n${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\nBeskrivning:\n${l.description}\n`;
  const html = `<p><strong>Ny förfrågan om hembesök</strong> – svara inom 48 timmar.</p><table cellpadding="4">${rows.map(([k, v]) => `<tr><th align="left">${esc(k)}</th><td>${esc(v)}</td></tr>`).join("")}</table><p><strong>Beskrivning</strong></p><p>${esc(l.description).replace(/\n/g, "<br>")}</p>`;
  return { to, from: { email: from, name: "Dränering Helsingborg" }, subject: `Ny förfrågan: ${l.service} i ${l.area}`.slice(0, 150), text, html, ...(l.email ? { replyTo: l.email } : {}) };
}

export async function notifyLead(email: EmailBinding, l: LeadRow, to: string, from: string): Promise<boolean> {
  try { await email.send(buildLeadEmail(l, to, from)); return true; }
  catch (e) { console.error(JSON.stringify({ event: "lead_notify_failed", code: (e as { code?: string }).code ?? "unknown" })); return false; } // ingen PII i loggen
}

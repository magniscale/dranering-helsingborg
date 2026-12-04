// Servervalidering av hembesöksförfrågan. Inga beroenden.
export interface LeadInput {
  service: string; area: string; propertyType: string; description: string;
  contactPref: string; name: string; phone: string; email: string; preferredTime: string;
  consent: boolean; website: string; turnstileToken: string; idempotencyKey: string;
}
export type Errors = Record<string, string>;

export const PROPERTY_TYPES = ["villa", "radhus", "fritidshus", "brf", "foretag", "annat"] as const;
export const CONTACT_PREFS = ["telefon", "epost", "valfritt"] as const;
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function normalize(raw: Record<string, unknown>): LeadInput {
  return {
    service: str(raw.service, 60), area: str(raw.area, 80), propertyType: str(raw.propertyType, 20),
    description: str(raw.description, 2000), contactPref: str(raw.contactPref, 20) || "valfritt",
    name: str(raw.name, 100), phone: str(raw.phone, 30), email: str(raw.email, 120),
    preferredTime: str(raw.preferredTime, 200),
    consent: raw.consent === true || raw.consent === "true" || raw.consent === "on",
    website: str(raw.website, 200), turnstileToken: str(raw.turnstileToken ?? raw["cf-turnstile-response"], 2100),
    idempotencyKey: str(raw.idempotencyKey, 80),
  };
}

export function validate(l: LeadInput, allowedServices: readonly string[]): Errors {
  const e: Errors = {};
  if (!allowedServices.includes(l.service)) e.service = "Välj en tjänst.";
  if (l.area.length < 2) e.area = "Ange ort eller postnummer.";
  if (!(PROPERTY_TYPES as readonly string[]).includes(l.propertyType)) e.propertyType = "Välj fastighetstyp.";
  if (l.description.length < 10) e.description = "Beskriv kort problemet (minst 10 tecken).";
  if (!(CONTACT_PREFS as readonly string[]).includes(l.contactPref)) e.contactPref = "Ogiltigt val.";
  if (l.name.length < 2) e.name = "Ange ditt namn.";
  const digits = l.phone.replace(/[^\d]/g, "");
  const phoneOk = /^[+\d][\d\s\-()]{5,}$/.test(l.phone) && digits.length >= 7 && digits.length <= 15;
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(l.email);
  if (!phoneOk && !emailOk) { e.contact = "Ange telefonnummer eller e-postadress."; }
  if (l.phone && !phoneOk) e.phone = "Ogiltigt telefonnummer.";
  if (l.email && !emailOk) e.email = "Ogiltig e-postadress.";
  if (/\b\d{6,8}[-+]?\d{4}\b/.test(l.description)) e.description = "Skriv inte personnummer i beskrivningen.";
  if (!l.consent) e.consent = "Du behöver godkänna hanteringen av dina uppgifter.";
  if (!/^[A-Za-z0-9_-]{16,80}$/.test(l.idempotencyKey)) e.idempotencyKey = "Saknar giltig förfrågnings-id.";
  return e;
}

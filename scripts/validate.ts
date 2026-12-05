// Innehållsvalidering utan beroenden. `--launch` lägger på lanseringsgrindar.
import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
const R = new URL("../", import.meta.url).pathname;
const J = (p: string) => JSON.parse(readFileSync(R + p, "utf8"));
const launch = process.argv.includes("--launch");
const errors: string[] = [], blockers: string[] = [];
const err = (m: string) => errors.push(m);

function load(kind: string) {
  const dir = `${R}src/content/${kind}/`; if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith(".md")).map((f) => {
    const t = readFileSync(dir + f, "utf8"); const m = t.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    if (!m) { err(`${kind}/${f}: saknar frontmatter`); return null; }
    const fm: Record<string, any> = {}; for (const l of m[1].split("\n")) { const i = l.indexOf(": "); fm[l.slice(0, i)] = JSON.parse(l.slice(i + 2)); }
    return { file: f, fm, body: m[2] };
  }).filter(Boolean) as { file: string; fm: Record<string, any>; body: string }[];
}
const guides = load("guides"), services = load("services");
const glossary: any[] = J("src/data/glossary.json"), sources: any[] = J("src/data/sources.json"), manifest = J("src/data/image-manifest.json");
const company = J("src/data/company.json");
const sIds = new Set(sources.map((s) => s.id)), gIds = new Set(glossary.map((g) => g.id)), imgs = new Set(manifest.illustrations.map((i: any) => i.id));
const svcSlugs = new Set(J("src/data/services.json").map((s: any) => s.slug)), guideSlugs = new Set(J("src/data/guides.json").map((s: any) => s.slug));
const STATUS = new Set(["draft", "review", "approved"]);

if (services.length !== 20) err(`tjänster: ${services.length} av 20`);
if (guides.length !== 50) err(`guider: ${guides.length} av 50`);
if (glossary.length !== 235) err(`ordlista: ${glossary.length} av 235`);
if (new Set(glossary.map((g) => g.id)).size !== glossary.length) err("ordlista: dubblettid");
for (const [kind, items] of [["guides", guides], ["services", services]] as const) {
  const slugs = new Set<string>(), titles = new Set<string>(), metas = new Set<string>();
  for (const { file, fm, body } of items) {
    const n = `${kind}/${file}`;
    if (file !== fm.slug + ".md") err(`${n}: slug matchar inte filnamn`);
    if (slugs.has(fm.slug)) err(`${n}: dubblettslug`); slugs.add(fm.slug);
    if (titles.has(fm.seoTitle)) err(`${n}: dubblett-title`); titles.add(fm.seoTitle);
    if (metas.has(fm.description)) err(`${n}: dubblett-description`); metas.add(fm.description);
    if (!STATUS.has(fm.status)) err(`${n}: ogiltig status`);
    for (const s of fm.sources) if (!sIds.has(s)) err(`${n}: okänd källa ${s}`);
    if (!imgs.has(fm.image)) err(`${n}: okänd bild ${fm.image}`);
    for (const g of fm.glossaryIds ?? []) if (!gIds.has(g)) err(`${n}: okänt begrepp ${g}`);
    for (const s of fm.serviceIds ?? fm.relatedServices ?? []) if (!svcSlugs.has(s)) err(`${n}: okänd tjänst ${s}`);
    for (const g of fm.relatedGuides ?? []) if (!guideSlugs.has(g)) err(`${n}: okänd guide ${g}`);
    if (/\bTODO\b|\blorem\b|\[ÅTERSTÅR|\bXXX\b/i.test(body)) err(`${n}: platshållartext`);
    if (/^# /m.test(body)) err(`${n}: H1 i body`);
    for (const m of body.matchAll(/\]\((\/[^)]*)\)/g)) {
      const mm = m[1].match(/^\/(tjanster|guider)\/([a-z0-9-]+)\/$/);
      if (mm && !(mm[1] === "tjanster" ? svcSlugs : guideSlugs).has(mm[2])) err(`${n}: trasig länk ${m[1]}`);
    }
    if ((fm.status === "approved") && (!fm.reviewer && !fm.reviewedAt && !fm.publishedAt)) err(`${n}: approved utan granskare/datum`);
  }
}
for (const g of glossary) { if (!imgs.has(g.image)) err(`ordlista ${g.id}: okänd bild`); if (!g.definition) err(`ordlista ${g.id}: saknar definition`); }
// Foton ur bildpaketet: alt-text, kreditering, licens, filer och högst 2 redaktionella användningar.
const photosJ: any[] = J("src/data/photos.json"), pagePhotosJ: Record<string, string[]> = J("src/data/page-photos.json");
const photoUse = new Map<string, number>();
for (const ids of Object.values(pagePhotosJ)) for (const id of ids) photoUse.set(id, (photoUse.get(id) ?? 0) + 1);
for (const ph of photosJ) {
  if (!ph.alt || ph.alt.length < 15) err(`foto ${ph.id}: saknar alt-text`);
  if (!ph.creator || !ph.license || !ph.licenseUrl || !ph.sourceUrl) err(`foto ${ph.id}: kreditering/licens saknas`);
  for (const v of ph.variants) if (!existsSync(R + "public" + v.file)) err(`foto ${ph.id}: fil saknas ${v.file}`);
  if ((photoUse.get(ph.id) ?? 0) > 2) err(`foto ${ph.id}: används ${photoUse.get(ph.id)} gånger (max 2)`);
}
for (const ids of Object.values(pagePhotosJ)) for (const id of ids) if (!photosJ.some((x) => x.id === id)) err(`okänt foto ${id}`);
for (const i of manifest.illustrations) { if (!i.alt) err(`bild ${i.id}: saknar alt`); if (!existsSync(`${R}public/${i.file}`)) err(`bild ${i.id}: fil saknas`); }
if (manifest.photoCandidates.some((p: any) => p.downloaded)) err("foton nedladdade utan licensbevis i manifestet");

// Lanseringsgrindar (blockerare, inte kodfel)
const need = ["legalName", "orgNumber", "email", "visitFee", "warranty", "reviewer"]; // telefon och prisintervall visas medvetet inte (ägarbeslut 2026-12-05)
for (const k of need) if (!company[k]) blockers.push(`company.json: ${k} ej bekräftat`);
const warnings: string[] = [];
if (!company.address) warnings.push("company.json: address saknas – lagen (2002:562) om elektronisk handel 8 § kräver adress. Ägarbeslut 2026-12-05: läggs in när postboxen i Helsingborg är öppnad.");
if (!services.some((s) => s.fm.status === "approved")) blockers.push("ingen tjänst har status approved");
if (!guides.some((s) => s.fm.status === "approved")) blockers.push("ingen guide har status approved");
if (!company.verifiedCoverage.length) blockers.push("ingen ort har verifierad täckning (ortssidor publiceras inte)");
const envProd = existsSync(R + ".env.production") ? readFileSync(R + ".env.production", "utf8") : "";
const tsKey = process.env.PUBLIC_TURNSTILE_SITE_KEY ?? (envProd.match(/^PUBLIC_TURNSTILE_SITE_KEY=(\S+)/m)?.[1] ?? "");
if (!tsKey || /^[123]x0{10,}/.test(tsKey)) blockers.push("PUBLIC_TURNSTILE_SITE_KEY saknas eller är Cloudflares testnyckel");
const wr = readFileSync(R + "wrangler.jsonc", "utf8").split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");
if (!/"d1_databases"/.test(wr) || /<fylls i>|0{8}-0{4}/.test(wr)) blockers.push("wrangler.jsonc: D1-databas (DB) ej konfigurerad med riktigt database_id");
if (!/"ratelimits"/.test(wr)) blockers.push("wrangler.jsonc: rate-limit-binding LEAD_LIMITER saknas");
if (/localhost|127\.0\.0\.1/.test(wr)) blockers.push("wrangler.jsonc: ALLOWED_ORIGINS innehåller lokal adress");
// Manuella godkännanden – sätts av ägaren först när de är gjorda:
if (process.env.LAUNCH_DOMAIN_APPROVED !== "1") blockers.push("Domän, DNS och Cloudflare Access ej godkända (sätt LAUNCH_DOMAIN_APPROVED=1 när klart)");

const report = { generatedAt: new Date().toISOString(), counts: { services: services.length, guides: guides.length, glossary: glossary.length }, errors, blockers };
mkdirSync(R + "reports", { recursive: true }); writeFileSync(R + "reports/validation.json", JSON.stringify(report, null, 2));
for (const w of warnings) console.log(" VARNING: " + w);
console.log(`Validering: tjänster ${services.length}/20, guider ${guides.length}/50, ordlista ${glossary.length}/235, fel ${errors.length}, blockerare ${blockers.length}`);
errors.forEach((e) => console.log(" FEL:", e));
if (launch) { blockers.forEach((b) => console.log(" BLOCKERARE:", b)); }
process.exit(errors.length || (launch && blockers.length) ? 1 : 0);

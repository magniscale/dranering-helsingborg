# Dränering Helsingborg – webbplats (Astro + Cloudflare)

Statisk Astro-sajt (TypeScript, content collections) med en Cloudflare Worker för `POST /api/lead`.
**Status: utkast i privat förhandsläge. Inget är publicerat, ingen domän/DNS är ändrad.**
Läs `RAPPORT.md` för verifierat/ej verifierat och `KOMPLETTERINGSLISTA.md` för vad ägaren måste bekräfta.

## Kommandon
| Kommando | Gör |
|---|---|
| `npm ci` | installera från `package-lock.json` (Node ≥ 22.23.4) |
| `npm run content` | slår ihop `data-src/` + `content-src/` till `src/content/` (Python 3) |
| `npm run check` | innehållsvalidering + `astro check` |
| `npm test` | enhetstester (Worker, sök, termmarkering); fungerar utan installation |
| `npm run build` | preview-bygge: alla utkast, `noindex`, robots stänger allt, + länkrapport |
| `npm run build:production` | stoppar tills alla lanseringsgrindar är gröna; publicerar endast `approved` |
| `npm run preview` / `npm run dev` | lokal server (utan Worker) |
| `npx wrangler dev -c wrangler.dev.jsonc` | lokal server med Worker, lokal D1 och `_headers` (se RAPPORT) |
| `node scripts/qa/e2e.mjs`, `scan320.mjs` | webbläsartester mot wrangler dev |

## Arkitektur
- `src/content/guides|services` (genereras från briefar + text), `src/data/*` (ordlista 235, källor, orter, exempel, bildmanifest, företagsuppgifter).
- En guidemall (`pages/guider/[slug].astro`), en tjänstemall, en områdesmall. Ordbok `/ordbok/` serverrenderas med alla 235 poster; sök är progressive enhancement.
- Termmarkering sker vid build (`src/lib/annotate.ts`, rehype-plugin): första förekomsten av guidens `glossaryIds` blir en länk `/ordbok/#id`. `src/scripts/popover.ts` visar definition + SVG först vid hover/fokus/tryck (hämtar `/ordbok/terms.json`).
- Worker (`worker/`): validering, Origin-kontroll, Turnstile Siteverify, rate limit (binding), idempotens (D1), no-store, ingen PII i loggar.
- Statusar: `draft → review → approved`. I `SITE_MODE=production` renderas och indexeras bara `approved`.

## Deployment via GitHub + Cloudflare Workers Builds

**Redan gjort i Cloudflare-kontot (2026-12-04):** workers.dev-subdomänen `helsingborg-dranering`, D1-databasen `dranering-leads-staging` (EU, tabellen skapad), Turnstile-widgeten (publik nyckel i `.env.production`).

### Fas 1 – låst testversion
1. Skapa ett **privat** tomt repo på GitHub och pusha projektet:
   `git remote add origin git@github.com:<konto>/<repo>.git && git push -u origin main`
2. Cloudflare-dashboarden → **Workers & Pages → Create → Import a repository** → anslut GitHub → välj repot.
   - Worker-namn: `dranering-helsingborg` (måste matcha `wrangler.jsonc`)
   - Build command: `npm run build` · Deploy command: `npx wrangler deploy`
   - Non-production branch deploy command: `npx wrangler versions upload` · Root directory: `/`
3. Efter första bygget: sätt hemligheterna `TURNSTILE_SECRET_KEY` och `HASH_SALT` (Settings → Variables and Secrets, typ *Secret*) och slå på **Cloudflare Access** för workers.dev- och preview-adresserna.
4. Testa: `https://dranering-helsingborg.helsingborg-dranering.workers.dev/`

Varje push till `main` bygger och laddar upp på nytt. Andra grenar får en egen preview-adress.

### Fas 2 – lansering på egen domän
1. Domänen **dräneringhelsingborg.se** finns som zon i Cloudflare. Tekniskt namn (punycode): `xn--drneringhelsingborg-hwb.se`. Ange namnservrarna `aleena.ns.cloudflare.com` och `chip.ns.cloudflare.com` hos registraren.
2. Skapa produktionsdatabasen (`dranering-leads`, EU) och byt `database_id`. Kör `npx wrangler d1 migrations apply dranering-leads --remote`.
3. Lägg till `{ "pattern": "xn--drneringhelsingborg-hwb.se", "custom_domain": true }` (och `www.` om den ska användas) i `routes`, och `https://xn--drneringhelsingborg-hwb.se` i `ALLOWED_ORIGINS`. Webbläsare skickar Origin i punycode. `site` och Turnstile är redan inställda på domänen.
4. Byt build command till `LAUNCH_DOMAIN_APPROVED=1 npm run build:production`. Bygget stoppar tills alla grindar är gröna.
5. CSP: byt från `Report-Only` till skarp. HSTS först efter verifierad HTTPS.

Rollback: Workers & Pages → dranering-helsingborg → Deployments → välj föregående version → *Rollback*.

### Lokal test med Turnstiles testnycklar
Den riktiga nyckeln fungerar bara på godkända domäner. Bygg därför så här lokalt:
`PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA npm run build && npx wrangler dev -c wrangler.dev.jsonc`

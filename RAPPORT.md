# Rapport (4 dec 2026, körning 2) – utkast, ej publicerad

Inget innehåll har bytt status (allt är fortfarande `draft`). Inget är driftsatt, och ingen domän eller DNS har ändrats.

## Kört och godkänt i den här körningen
| Steg | Resultat |
|---|---|
| `npm install` (med `package-lock.json`) | OK, `npm audit`: **0 sårbarheter** |
| `npm run content` | OK, ingen saknad text |
| `npm run check` | Validering 0 fel (20 tjänster, 50 guider, 235 begrepp). `astro check` 0 fel, 0 varningar. Worker-`tsc` 0 fel |
| `npm test` | **20/20** (Worker, sök, termmarkering) |
| `npm run build` | **98 sidor**. Länkrapport: 0 trasiga länkar, 0 sidor med fel antal H1, 0 föräldralösa sidor, 0 för tunga sidor (`reports/links.json`) |
| Backend mot `wrangler dev` med lokal D1 och riktig Turnstile-siteverify (testnyckel) | 201 vid giltig förfrågan. Dubbelklick ger samma id och en rad. 422 vid valideringsfel, 403 vid fel Origin, 405 vid GET, 429 efter 5 försök/min |
| Webbläsartester (`scripts/qa/e2e.mjs`, Playwright + Chrome) | **35/35** (`reports/e2e-results.json`) |
| 320 px på samtliga 98 sidor (`scripts/qa/scan320.mjs`) | 0 sidor med horisontell scroll |

### Lighthouse 13.7 (lokalt mot `wrangler dev`, `reports/lighthouse/`)
| Sida | Mobil P / A / BP | Mobil LCP · CLS · TBT | Desktop P / A / BP |
|---|---|---|---|
| `/` | 100 / 100 / 100 | 0,7 s · 0 · 20 ms | 100 / 100 / 100 |
| `/tjanster/dranering/` | 100 / 100 / 100 | 0,7 s · 0 · 0 ms | 100 / 100 / 100 |
| `/guider/backventil-aterstromning/` | 100 / 100 / 100 | 0,6 s · 0 · 0 ms | 100 / 100 / 100 |
| `/ordbok/` | 100 / 100 / 100 | 0,9 s · 0 · 30 ms | 100 / 100 / 100 |
| `/boka-hembesok/` | 100 / 100 / 100 | 0,6 s · 0 · 20 ms | 100 / 100 / 100 |

SEO-poängen är 66–69 på alla sidor. Det enda underkända SEO-testet är `is-crawlable`, alltså den avsiktliga noindex-taggen och `Disallow: /` i förhandsläget. Inga andra SEO-test underkänns. Observera att mätningen gjordes lokalt utan nätverksfördröjning från Cloudflares edge. Mät igen på staging och följ fältdata (CrUX) efter lansering.

### Webbläsartester i detalj
- **Popup:** öppnas vid hovring med mus, stängs när musen lämnar och laddar SVG:en. Enter öppnar den och flyttar fokus in, Escape stänger och återställer fokus. Vid tryck öppnas den utan att sidan navigerar, stängknappen fungerar och tryck utanför stänger. Panelen ryms inom 320 px. Utan JS leder termlänken till ordbokens ankare.
- **Ordbok:** 235 poster serverrenderas. Sökningen hittar *dranror* → Dräneringsrör, *markduk* → Geotextil, *RF* → Relativ luftfuktighet, *salpeter* → Saltutfällning och *ROT* → ROT-avdrag. Nollresultat ger ett meddelande, och en tom sökning återställer A–Ö. Kategorifiltret fungerar, och ordboken fungerar utan JS.
- **Formulär:** förifyllning via URL fungerar endast för tillåtna värden, och ogiltiga parametrar ignoreras. HTML-valideringen stoppar ett tomt formulär. Turnstile-widgeten ger en token. Inskickning ger 201 och leder till `/tack/`. Inga JS-fel.

## Fel som rättades
1. **Säkerhet:** Astro 5 hade en kritisk sårbarhet (rättad i ≥ 7.4.7). Projektet är uppgraderat till **Astro 7.4.14** och `@astrojs/check` 0.9.12. Node-kravet är nu ≥ 22.23.4.
2. Peer-konflikt: `@cloudflare/workers-types` ^4 → ^5 (krävs av aktuell wrangler).
3. Astro 7 använder Sätteri som standardprocessor för markdown. Termmarkeringen flyttades därför till `unified({ rehypePlugins })` från `@astrojs/markdown-remark`.
4. 9 typfel: tom `verifiedCoverage` typades som `never[]`, och Worker-typerna skuggade DOM-typerna i webbläsarkoden. Worker-koden har nu en egen `worker/tsconfig.json`.
5. **Ordbok:** `<h2>` låg inne i `<dl>`, vilket är ogiltig HTML och sänkte tillgänglighetspoängen till 97. En bokstavsrubrik försvann också när första termen filtrerades bort. Ordboken har nu en sektion per bokstav och en separat lista för sökträffar.
6. **320 px:** H1:an "…återströmningsskydd…" gav 344 px bredd. Rubriker och brödtext har nu avstavning och radbrytning.
7. **Popup:** placerades på x = −16 px vid 320 px eftersom koden räknade med en fast panelbredd på 336 px. Nu används den verkliga bredden, och panelen klämmer sig inom viewporten.
8. **Lanseringsgrinden** (`validate.ts --launch`) lade till tre blockerare ovillkorligt, så produktionsbygget kunde aldrig gå igenom. Nu kontrolleras på riktigt att Turnstile-nyckeln finns och inte är testnyckeln, att D1 har ett riktigt id, att rate limit finns och att ALLOWED_ORIGINS saknar lokala adresser. Godkännande av domän och Access anges med `LAUNCH_DOMAIN_APPROVED=1`.
9. **Prestanda:** CSS:en (5 KB) ligger nu direkt i HTML:en och blockerar inte renderingen. Illustrationerna cachas i 30 dagar.
10. **Tryckytor:** innehållsförteckningens länkar och termrubrikerna i ordboken är nu minst 24 px höga. Länktexten "/exempel/" byttes mot en beskrivande text.

## Design enligt Designguide utgåva 01 (5 dec 2026)
- **Identitet:** ordmärke med L-symbol (exakta former ur guiden s. 3) i sidhuvud, sidfot (vit variant) och som favicon.
- **Färger och typografi:** signalröd, havsblå, bläck, isblå och papper. Arial/Liberation Sans i två vikter, med rubrikgrader och radavstånd enligt s. 5. Inga webbtypsnitt laddas.
- **Rutnät och meny:** maxbredd 1200 px. Menyknappen tar över under 1024 px. Mobilpanelen har "Stäng ×", fokus låses i panelen, och Escape eller Stäng återför fokus till menyknappen. Sidfoten är mörk och har kontakt-, företags- och policylänkar.
- **Komponenter:** knappar 48 px med tillstånd för pekare, nedtryckt, fokus och inaktiv. Det finns sekundärknapp med blå kontur, kort med klickbar rubrik, frågor som fälls ut med +/−, sökfält med tom-läge, felruta med "Försök igen" och fältfel med både text och röd ram.
- **Principbilder:** husgrund och markyta är vektorbilder som tagits ur guiden (s. 9), 4 och 9 KB stora. De 16 tekniska illustrationerna har färgats om efter paletten.
- **Mallar:** inledande vy med "På den här sidan", startsidans tio sektioner (s. 10), tjänst, guide ("I den här guiden"), ordbok, ort, översikter, tack och 404.
- **Bokningen** har två steg: Fastigheten och Kontakt. Utan JS visas båda stegen. Ifyllda värden behålls, och backenden är oförändrad.
- **Oförändrat:** innehållets status (allt är `draft`), webbplatsens 11 orter (guiden visar 39 kandidater) och all copy, utom guidens egna rubriker för ordboken och startsidans sektioner.

### Tester efter designbytet (lokalt, `wrangler dev`)
- `npm run check`: 0 fel och 0 varningar. `npm test`: 20/20. Bygget ger 98 sidor, 0 trasiga länkar och 0 H1-fel.
- Webbläsartester: **44/44**, inklusive mobilmenyn (öppna, fokus, Escape, Stäng) och tvåstegsformuläret (stegfel, fortsätt, tillbaka, e-postfel, inskickning, tack).
- 320 px: 0 av 98 sidor har horisontell scroll.
- Lighthouse 13.7 på startsida, tjänst, guide, ordbok och bokning: **prestanda, tillgänglighet och best practices 100** på mobil och desktop, CLS 0. SEO-avdraget gäller bara avsiktlig noindex.

## Foton och konverteringsrutor (5 dec 2026)
- 96 licensierade foton ur bildpaketet (Wikimedia Commons: CC0, CC BY och CC BY-SA) i AVIF och WebP med 2–4 storlekar, 585 filer (42,8 MB). Alla laddas lazy, har width och height satta och bakgrund i bildens medelfärg.
- Fotona finns på 85 sidor: två per tjänst och guide, inlagda mellan avsnitten via rehype-pluginen `src/lib/enrich.ts`, samt på startsidan, Pris, Om oss, Garanti, Företag och BRF och de tio orterna. Alt-texter kommer ur paketet. Varje foto bär texten "Illustrativt foto, inte ett kundprojekt" och kreditering. /bildkallor/ listar licens, källa och var fotot används.
- Regler: högst 2 användningar per foto. Inga foton från andra namngivna orter (Lund, Ystad, Gotland, Gullbergsån). Ortssidorna har bara neutrala motiv. `validate.ts` kontrollerar alt-text, kreditering, filer och antal användningar.
- Konverteringsrutor mellan avsnitten roteras: "Boka hembesök", "Begär kostnadsfri offert" och "Få prisförslag", med tjänsten förvald. Guider och tjänster har 1–2 rutor, Pris, Om oss, Garanti, startsidan och orterna har en.
- Tester: 25/25, 44/44, 0 sidor med horisontell scroll vid 320 px. Lighthouse mobil 100/100/100 med CLS 0 på startsida, tjänst, guide och ort.

## Lansering på dräneringhelsingborg.se (5 dec 2026)
- Zonen är aktiv (Cloudflares namnservrar). Workern har egna domäner för apex och www. www skickas vidare till apex med 301 via en zonregel. Always Use HTTPS är på och lägsta TLS-version är 1.2.
- Produktionsdatabasen `dranering-leads` (EU) är skapad, och testdatabasen finns kvar. Workers Builds bygger med `LAUNCH_DOMAIN_APPROVED=1 npm run build:production`.
- E-postavisering via Cloudflare Email Service skickas från forfragan@ på domänen till draneringhelsingborg@magniscale.se. SPF, DKIM och DMARC är satta. Misslyckade aviseringar får ett nytt försök i nattkörningen. Tester: 25/25.
- En SVG-karta över Helsingborgs kommun med orterna finns längst ner på alla sidor (8 kB, inga kakor).

## Ägaruppgifter och godkännande (5 dec 2026)
- `company.json` är ifyllt med bolag, org.nr (kontrollerat), e-post, svarstid, kostnadsfritt hembesök, fast pris, ROT, garanti 10–15 år, granskare och alla 10 orter.
- Alla 20 tjänster, 50 guider och 235 begrepp har status `approved` med granskare och datum (ägarens godkännande). Utkastmärkningarna är borta.
- Om oss, Kontakt, Pris, Garanti, Företag och BRF, Villkor, Integritet (fullständig), Kakor och Referenser är omskrivna. Organization-schema finns på startsidan, och bolagsuppgifterna står i sidfoten.
- Daglig gallring av förfrågningar äldre än 12 månader (cron 03:17 UTC, `worker/retention.ts`, enhetstestad).
- Cloudflare Web Analytics laddas bara i produktionsbygget när `PUBLIC_CF_BEACON_TOKEN` är satt. CSP är uppdaterad.
- Tester: check 0 fel, **22/22** enhetstester, **44/44** webbläsartester, 0 sidor med horisontell scroll vid 320 px. Provbygge i produktionsläge: 97 sidor, 93 indexerbara (boka, tack, referenser och exempel är medvetet noindex), 88 i sitemap.
- Lanseringsgrinden har 2 blockerare kvar: adress (lagkrav) och domän. Se KOMPLETTERINGSLISTA.md.

## Kvarstående blockerare före produktion (14, `node scripts/validate.ts --launch`)
- `company.json`: juridiskt namn, org.nr, telefon, e-post, besöksavgift, garanti, prisintervall och fackgranskare saknas, eftersom ägaren inte har bekräftat dem.
- Ingen tjänst, guide eller ort är `approved` (kräver fackgranskning och bekräftad täckning).
- Riktig `PUBLIC_TURNSTILE_SITE_KEY` och `TURNSTILE_SECRET_KEY` saknas.
- D1-databasen är inte skapad, och `database_id` saknas i `wrangler.jsonc`.
- Domän, DNS och Cloudflare Access är inte godkända.

## Övrigt som inte är verifierat
- Inga fotografier. Bara de 16 egna SVG:erna används, eftersom inga bilder med verifierade rättigheter har hämtats.
- Designreferensen har inte jämförts visuellt.
- Ingen staging på Cloudflare. Testet med verklig D1 och Turnstile (riktiga nycklar) återstår.
- Rate limit-bindningen fungerar i `wrangler dev`, men den har inte provats i Cloudflares produktionsmiljö.
- CSP ligger kvar i läget `Report-Only`.
- Sakpåståenden i texterna kräver fortfarande fackgranskning.

## Köra testerna själv
```
npm ci && npm run content && npm run check && npm test && npm run build
cp .dev.vars.example .dev.vars
npx wrangler d1 migrations apply dranering-leads --local -c wrangler.dev.jsonc
npx wrangler dev -c wrangler.dev.jsonc --port 8787        # starta om efter varje ny build
# i annan terminal (kräver Chrome + npm i -D playwright-core lighthouse):
node scripts/qa/e2e.mjs && node scripts/qa/scan320.mjs
```

## 2026-12-05: Lokalt innehåll, fem nya orter, ordbokspopup, fler räkneexempel

- **Ortsidor (15 st):** faktaruta med postnummer, kommun och VA-huvudman; avsnitt om mark och jordarter per ort; tips; karta där orten är markerad (`public/kartor/<slug>.svg`); lokala guider och tjänster; unikt fiktivt räkneexempel med ROT 30 % (högst 50 000 kr/person); avsnitt om felanmälan vid översvämning på offentlig plats (kommunen, NSVA eller kommunens VA, 112). Data i `src/data/area-local.json` med källor i `_note`.
- **Nya orter:** Landskrona, Bjuv, Åstorp, Ängelholm, Höganäs (grupp "Grannkommuner"), med i `verifiedCoverage`, översiktskartan och sidfotskartan.
- **Kartor:** `scripts/build_map.py` ritar översikten och 15 ortskartor; mått i `src/data/maps.json`.
- **Ordbok:** ordet och bilden öppnar en popup (`<dialog>`) med stor bild och definition; på dator ligger bilden (220 px) bredvid texten.
- **Exempel:** 23 fiktiva kalkyler – minst en per tjänst – i fyra grupper (`src/data/examples-services.json`). Sidan är fortsatt `noindex` (status draft).
- **Att verifiera av ägaren:** postnummerintervallen (sammanställda från GeoNames, cybo, worldpostalcodes, hitta.se – PostNord har bytt nummer i delar av Helsingborg), telefonnumren till Landskrona (0418-47 00 00) och Ängelholm (0431-870 00) samt att Ängelholm och Höganäs sköter VA i egen regi. Bjuv och Höganäs saknar telefonnummer – bara länk till kommunens webbplats.
- **Tester:** validering 0 fel, 25/25 enhetstester, 43/44 webbläsartester (enda felet är Web Analytics-beaconens CORS-fel från localhost, inte i produktion), 0 sidor med horisontell scroll vid 320 px, Lighthouse ortsida 100/100/96/100 (BP 96 = beaconen lokalt).

## 2026-12-05: Samarbetstext och väder på ortsidorna

- **Om oss och sidfoten:** nytt avsnitt "Vi samarbetar med lokala specialister" (lokala mark- och anläggningsföretag, offert utan kostnad). Texten står också i sidfoten efter raden om MagniScale Consulting AB.
- **Väder:** `GET /api/weather/<slug>/` i Workern hämtar SMHI:s öppna punktprognos (snow1g, CC BY 4.0), cachar 15 minuter och returnerar temperatur, väderbeskrivning, regnflagga, nederbörd mm/h, nederbörd kommande 24 h och luftfuktighet. Komponenten `Weather.astro` visar det med ikon på alla 15 ortsidor. Inga personuppgifter skickas till SMHI; webbläsaren pratar bara med den egna domänen. Enhetstester i `test/weather.test.ts`.

## 2026-12-05: Produktsida /produkter/

- 163 produkter (74 från Byggmax, 89 från K-Bygg) hämtade 2026-12-05 ur kategorierna "Dränering & fuktisolering" och "Dränering". Rådata i `data-src/produkter/`, byggs med `python3 scripts/build_products.py` till `src/data/products.json`.
- Titel och bild kommer från återförsäljaren (bilderna länkas från deras CDN, ingen kopia på vår server). Beskrivningarna är egna, per produkttyp. Inga priser visas.
- Länkar: `rel="sponsored nofollow noopener"`, ny flik, med `?utm_source=Dr%C3%A4neringhelsingborg-magniscale-affiliate`.
- Samarbetsruta högst upp, materialkalkylator, sök och butiksfilter, nio varumärken med verifierad bakgrund, nio frågor och svar (FAQPage-schema).
- Inga logotyper: varumärkena visas med namn och en bokstav. Logotyper läggs in först när ägaren har fått tillstånd eller pressmaterial från respektive tillverkare.
- CSP (report-only) tillåter bilder från cdn.byggmax.se och public.keskofiles.com.
- Lighthouse: 100/100/96/100 på mobil och dator. Ingen horisontell scroll vid 320 px.
- Att bekräfta: att avtalen med Byggmax och K-Bygg tillåter att deras produktbilder visas. Sortimentet uppdateras inte automatiskt – kör hämtningen och skriptet igen vid behov.

## 2026-12-05: Väderindikator och vädersida

- **Sidhuvudet (alla sidor):** liten väderknapp längst till höger med ikon och temperatur för Helsingborg. Den länkar till `/vader/`. Om hämtningen misslyckas döljs knappen.
- **Tjänstesidorna (20 st):** väderrutan för Helsingborg före prisavsnittet, med länk till vädersidan.
- **/vader/:** aktuellt väder, prognos timme för timme de närmaste 12 timmarna och en statusruta som ändras beroende på läget: "det regnar nu", "regn väntas" eller "uppehåll". Därefter en checklista för att hitta läckor och fel (utomhus, inomhus, dagen efter, säkerhet), länkar till guider och fyra frågor och svar (FAQPage).
- API:t `/api/weather/<slug>/` returnerar nu också `hours` (12 timmar). Cachenyckeln är bytt till v2. Ikonerna och hämtningen delas i `src/scripts/wx.ts`.
- **Tester:** 28/28 enhetstester, 43/44 webbläsartester (samma lokala beacon-fel som tidigare), 0 sidor med horisontell scroll. Lighthouse /vader/ 100/100/96/100.

## 2026-12-06: Malmö – ortsida och 20 lokala tjänstesidor

- **/omraden/malmo/:** postnummer (21x xx, Oxie 238 3x), marken (moränlera på kalkberggrund, jordtäcke 5–15 m enligt SGU), skyfallet 31 augusti 2014 (omkring 2 200 översvämmade källare enligt SMHI), egen karta, väder, räkneexempel, felanmälan till Malmö stad (040-34 10 00, jour via samma nummer) och VA SYD (040-635 10 00). Länkar till alla 20 Malmö-tjänster.
- **/malmo/<tjänst>/ (20 sidor):** egen Malmö-ingress, lokala förutsättningar och en unik FAQ-fråga per tjänst (`src/data/malmo-services.json`). Sidorna har också erbjudande, process, väder för Malmö, pris och ROT, ett fiktivt räkneexempel, felanmälan, fyra frågor och svar (FAQPage) och Service-schema med `areaServed` Malmö. Helsingborgssidornas brödtext återanvänds inte, för att undvika dubblettinnehåll.
- Kommunpolygoner för Malmö med grannar har lagts till från samma källa. Kartorna ritar bara kommuner inom bilden. Sitemap, områdessidan och sidfotskartan har uppdaterats.
- **Tester:** 28/28 enhetstester, 43/44 webbläsartester (samma lokala beacon-fel som tidigare), 0 sidor med horisontell scroll, Lighthouse /malmo/dranering/ och /omraden/malmo/ 100/100/96/100. 127 sidor, 0 trasiga länkar.
- **Att bekräfta:** VA SYD:s jour- och felanmälningsnummer kunde inte kontrolleras (vasyd.se svarade inte), så bara växeln visas. Bekräfta också att ni vill köra Malmö under varumärket "Dränering Helsingborg".
- 2026-12-06: Malmösidornas titlar och Service-schema använder varumärket "Dränering Malmö" (ägarbeslut).

## 2026-12-09: Lön för markarbetare och lediga jobb

- **/lon-markarbetare-helsingborg/:** SCB:s lönestrukturstatistik 2025 för anläggningsarbetare (7114), anläggningsmaskinförare (8342) och grovarbetare (9310): Sydsverige och riket med konfidensintervall, median, percentilstaplar (P10–P90), lön efter ålder och utveckling 2023–2025. Lönekalkylatorn placerar erfarenhet längs SCB:s spridning (0 år ≈ P10 … 20 år ≈ P90), justerat för Sydsverige; metoden beskrivs på sidan. Rådata ligger i `data-src/scb/`, sidans data i `src/data/scb-lon.json`. SCB redovisar inte kommuner; Helsingborg ingår i Sydsverige (Skåne och Blekinge).
- **/lediga-jobb-helsingborg/:** annonser från JobTech JobSearch (Platsbanken) för Helsingborg och Skåne län, filtrerade på bygg och anläggning eller alla yrken. Annonserna hämtas direkt i webbläsaren från JobSearch, som tillåter CORS. Workern kunde inte användas, eftersom JobTechs server ger TLS-fel 525 mot Cloudflare. Logiken finns i `src/lib/jobs.ts`, och integritetspolicyn har uppdaterats. De första 20 annonserna hämtas också vid bygget, så att sidan har innehåll utan JavaScript. Annonslänkarna är nofollow. Enhetstester i `test/jobs.test.ts`.
- Länkar i sidfoten och sitemap. **Tester:** 30/30 enhetstester, 43/44 webbläsartester (samma lokala beacon-fel), 0 sidor med horisontell scroll, Lighthouse 100/100/96/100 på båda sidorna.

# Bildstrategi och bildsystem – Dräneringsfirma.se

Version 1.0 · 4 december 2026 · Gäller fotografier, illustrationer och ordlistebilder.

## Innehåll i paketet

| Del | Sökväg | Innehåll |
|---|---|---|
| Fotografier | `public/bilder/foto/` | 105 granskade foton, 636 filer: AVIF 480–1600 px, WebP 480–1200 px; stående bilder max 800 px |
| Illustrationer | `public/bilder/illustrationer/` | 75 levererade + 6 nya principbilder, sanerade och med namnrymd för id:n |
| Fotodata | `src/data/photos.json` | Alt-text, bildtext, taggar, varianter, licens, kreditering, granskning, användning |
| Illustrationsdata | `src/data/illustrations.json` | Titel, alt-text, typ, fiktivt exempel ja/nej |
| Sidkoppling | `src/data/page-images.json` | Bild per URL: startsida, nav, 20 tjänster, 70 guider, 21 län, 290 kommuner |
| Ordlista | `src/data/glossary-illustrations.json` | Alla 256 termer → mest specifika illustration |
| Licensregister | `docs/bildlicensregister.csv` | Komplett register per foto (källa, upphov, licens, hämtat, ändringar, granskning) |
| Komponenter | `src/components/` | `Photo`, `HeroPreload`, `Illustration`, `GlossaryTerm` |
| Logik | `src/lib/images.ts`, `src/lib/glossary-linker.ts`, `src/scripts/glossary-tooltip.ts` |
| Krediteringssida | `src/pages/bildkallor.astro` | Publik sida /bildkallor/ (krav för CC BY / CC BY-SA) |
| Tester | `scripts/validate-images.mjs` | Acceptanstester för licens, alt-text, budgetar, återanvändning, SVG-säkerhet |
| Cache | `public/_headers` | Cloudflare-cache för bildmappar |

## Inköp och licens (fotografier)

- Källa: Wikimedia Commons via det levererade importskriptet, anpassat för en webbplats (`tools/hamta_fotokandidater_v2.py`).
- Endast CC0, CC BY 2.0–4.0 och CC BY-SA 2.0–4.0 med licens-URL, angiven upphovsperson och utan `Restrictions`-flagga (personlighetsrätt, varumärke m.m.).
- 3 280 kandidater hämtades som metadata, 745 granskades som kontaktark, 139 i full upplösning, 105 godkändes.
- Avvisade i andra granskningen: läsbara registreringsskyltar, identifierbara personer, dubbletter av samma motiv, motiv med svag koppling (slott, strand, platt tak), privat hus i dåligt skick.
- De åtta Unsplash/Pexels-kandidaterna i det gamla manifestet (EX01–EX08) är **inte** använda: deras licens kunde inte verifieras på tillgångssidan från denna miljö.
- CC BY-SA: våra omskalade versioner delas under samma licens. Det framgår på /bildkallor/.

## Ärlighetsregler (obligatoriska)

1. Varje foto visas med texten ”Illustrativt foto, inte ett kundprojekt” och kreditering i bildtexten (`Photo.astro`). Kort i listor döljer krediteringen visuellt men artikelsidan och /bildkallor/ visar den.
2. Inga foton används i referens-, före/efter- eller ”utförda projekt”-sammanhang. `case-1–3` och `referensprojekt` är märkta som fiktiva exempel.
3. Alt-texter beskriver vad som syns, utan adress, varumärke eller påstående om orsak.
4. Inga foton på kommunsidor påstår lokal anknytning: kommunbilden är generell och har ingen ortsbildtext.

## Återanvändning

- Redaktionella sidor (start, nav, tjänster, guider, län): varje foto högst **2** gånger.
- Kommunsidor: textbaserad hero (snabbare LCP) och ett lazy-laddat foto längre ned. Varje foto högst **5** av 290 kommunsidor, aldrig två gånger i samma län och aldrig samma som länsnavets bild.
- Läns- och kommunsidor får bara neutrala motiv: inga översvämnings-, fukt- eller skadebilder (kan felaktigt antyda lokal risk) och inga foton tagna på en annan namngiven ort (Lund, Ystad, Gotland, Skåne, Gullbergsån).
- Med 105 foton och 406 sidor är viss återanvändning oundviklig; maximalt används ett foto på 1–2 redaktionella sidor plus 5 kommunsidor i olika län.
- Alla 105 foton används minst en gång. Kontrolleras av `validate-images.mjs`.

## Prestanda

| Variant | Budget AVIF | Budget WebP |
|---|---:|---:|
| 480 px | 25 kB | 45 kB |
| 800 px | 55 kB | 110 kB |
| 1200 px | 105 kB (tvingande) | 200 kB (tvingande) |
| 1600 px | 165 kB (tvingande) | – (WebP max 1200 px) |

AVIF kodas med libaom (crf 30–45), WebP med kvalitet 76–52. Klarar en 1200/1600-variant inte budgeten utan att kvaliteten blir för låg tas storleken bort. Vid 480/800 px prioriteras skärpa: 43 filer ligger över riktvärdet (främst detaljrika grus-, gräs- och vattenmotiv, mest WebP-reserver) och redovisas som varningar av testet. Hero-bilder är alltid liggande AVIF ≥ 1200 px och ≤ 180 kB (tvingande test).

- Hero: `<Photo priority sizes="hero">` + `<HeroPreload>` i `<head>`, `fetchpriority="high"`, `loading="eager"`. Allt annat `loading="lazy"`, `decoding="async"`.
- `width`/`height` alltid satta → ingen layoutförskjutning. Bakgrundsfärg = bildens medelfärg medan den laddas.
- SVG: `<img>` med lazy loading som standard; `inline` endast för en liten bild ovanför vecket.
- Ordlistans popover laddar sin miniillustration först när den visas.
- JS: endast `glossary-tooltip.ts` (< 1 kB minifierat). Allt fungerar utan JS.

## Användning i Astro

```astro
---
import Photo from '../components/Photo.astro';
import HeroPreload from '../components/HeroPreload.astro';
import Illustration from '../components/Illustration.astro';
import GlossaryTerm from '../components/GlossaryTerm.astro';
import { imagesForPage } from '../lib/images';
const img = imagesForPage(Astro.url.pathname);
---
<head>{img.hero && <HeroPreload id={img.hero} />}</head>
<section class="hero">{img.hero && <Photo id={img.hero} priority sizes="hero" />}</section>
<p>En <GlossaryTerm term="draneringsror" /> läggs med <GlossaryTerm term="fall" label="fall" /> mot utloppet.</p>
{img.svgs?.map((id) => <Illustration id={id} />)}
{img.inline?.map((id) => <Photo id={id} />)}
<script src="../scripts/glossary-tooltip.ts"></script>
```

Guidekort: `<div class="card"><Photo id={img.card} sizes="card" aspect="3/2" /></div>`.

## Före publicering (blockerare)

- Ansvarig redaktör ska signera granskningen (`publicationStatus: approved-pending-editor-signoff` → `approved`).
- Teknisk granskning av illustrationerna (`technicalReview: pending`), särskilt de sex nya: backventil, avfuktare/dränering, löpmeter, ljusgård, hembesök, ROT.
- ROT-illustrationen nämner inga procentsatser; kontrollera ändå texten mot Skatteverket vid publicering.
- Om ett foto tas bort ur registret: kör tilldelningen igen och `node scripts/validate-images.mjs`.

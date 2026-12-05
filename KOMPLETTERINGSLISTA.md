# Kompletteringslista (uppdaterad 2026-12-05)

## Klart (bekräftat av ägaren 2026-12-05)
- Bolag: MagniScale Consulting AB, org.nr 559411-5593 (kontrollerat mot allabolag.se/Bolagsverket). Varumärke: Dränering Helsingborg.
- E-post: draneringhelsingborg@magniscale.se. Inget telefonnummer. Svarstid 48 timmar.
- Om oss: markentreprenör och dräneringsspecialist; egna maskiner; certifierade underentreprenörer med över 20 års erfarenhet.
- Alla 20 tjänster (egen regi + underentreprenörer, vi projektleder). Alla 10 orter.
- Hembesök kostnadsfritt. Fast pris. Vi sköter ROT. Inga prisintervall visas. Garanti 10–15 år (exakt i offerten). Företag och BRF: ja.
- Alla tjänstetexter, guider och ordboksbegrepp granskade och godkända av ägaren (markentreprenör) – `data-src/reviews.json`.
- Räkneexemplen behålls (märkta fiktiva). Inga referensprojekt tills vidare (sidan är noindex).
- Personuppgiftsansvarig: bolaget. Lagringstid 12 månader (automatisk gallring varje natt). Delas med underentreprenörer och Cloudflare.
- Statistik: Cloudflare Web Analytics (utan kakor). Grafisk profil (färger liknande HIF) godkänd av ägaren; inget samarbete.

## Kvar före lansering
- **Adress** (lagen 2002:562 om elektronisk handel 8 §): ägaren har valt att inte visa adress – beslut behövs. Produktionsbygget stoppar tills `company.address` är satt.
- **ID06 / Säker Vatten**: oklart om bolaget har någon av dem – nämns inte förrän det är bekräftat.
- **Domän**: byt namnservrar för dräneringhelsingborg.se till aleena.ns.cloudflare.com och chip.ns.cloudflare.com.
- **E-postavisering av förfrågningar** till draneringhelsingborg@magniscale.se: byggs när domänen är aktiv (Cloudflare Email Service kräver verifierad avsändardomän).
- **Web Analytics-token**: skapa sajten i Cloudflare (Analytics & Logs → Web Analytics → Add site) och fyll i `PUBLIC_CF_BEACON_TOKEN` i `.env.production`.
- Valfritt: F-skatt, momsregistreringsnummer och ansvarsförsäkring kan visas på Om oss när de är bekräftade.

# Kompletteringslista (ägaren måste bekräfta innan lansering)
- Juridiskt företagsnamn, org.nr, F-skatt, försäkring (`src/data/company.json`).
- Telefon, e-post, öppettider; vem ansvarar för leads.
- Vilka av de 20 tjänsterna och vilka orter som faktiskt utförs (`verifiedCoverage`).
- Garanti: tid, omfattning, undantag. Pris: intervall, moms, besöksavgift, offertprocess.
- Fackgranskare (namn/roll) som godkänner teknisk och lokal copy; därefter sätts status `approved` via `data-src/reviews.json`.
- Egna foton och kundgodkännanden; inga verkliga referenser finns.
- Integritetspolicy: personuppgiftsansvarig, rättslig grund, lagringstid, biträdesavtal (Cloudflare m.fl.).
- Cloudflare: konto, repo, D1, Turnstile-nycklar, Access för preview, val av CRM/e-post.
- Verifiera alla källor i `sources.json` (alla är `verify-before-publication`).

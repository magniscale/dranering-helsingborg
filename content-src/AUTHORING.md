# Skrivinstruktion (gäller alla textförfattare)

Du skriver redaktionell svensk webbtext för **Dränering Helsingborg**, en lokal utförare av dränering, dagvatten- och markarbeten i Helsingborg.
Texten publiceras på en SEO-sajt. Mål: den mest hjälpsamma, sakliga och källnära svenska texten om ämnet, som besvarar frågan först och leder till nästa steg (boka hembesök). Läsare: villaägare i Helsingborgsområdet.

## Källor till dina uppgifter
- Briefar: `/home/claude/dranering-helsingborg/data-src/guides.json` och `services.json` (rubriker, outline, steg, FAQ, länkar). Hitta din post via slug.
- Ordlista: `data-src/glossary.json` (använd begreppen naturligt och konsekvent med definitionerna; markera dem INTE själv, det görs automatiskt).
- Källregister: `data-src/sources.json` (källkoder som BOV, NSVA, SGU, ROT …).
- Underlag från PDF:erna: `docs/pdf-extract/01.txt` (innehållskarta, tjänster, FAQ, pris/ROT), `02.txt` (guider), `03.txt`.

## Absoluta regler (faktakontroll)
1. **Hitta inte på.** Inga priser eller prisintervall (utom: se ROT nedan), inga garantitider, inga certifieringar, inga kundcase, inga omdömen, inga anställda, inga årtal för företaget, inga "kostnadsfritt hembesök", inga fasta tider ("2–3 veckor"). Beskriv i stället vad som påverkar pris/tid.
2. **Inga påhittade lokala fakta.** Säg aldrig att en viss ort/ett visst område har en viss jordart, grundvattennivå eller översvämningsrisk. Lokala texter ska förklara *hur man tar reda på det* (SGU:s jordkartvisare, SGU:s grundvattenkartvisare, Helsingborgs digitala översvämningsmodell, NSVA, Ledningskollen) och vilka frågor man bör ta med. Fastställda fakta du får använda: NSVA är VA-huvudman/VA-bolag i Helsingborg; Ledningskollen är tjänsten för ledningsanvisning; Helsingborg stad har en digital modell för översvämningsrisk och en dagvattenplan/dagvattenpolicy; Helsingborg ligger i Skåne vid Öresund.
3. **ROT:** Endast det som står i underlaget får sägas: 30 procent av berättigad arbetskostnad och högst 50 000 kr per person och beskattningsår enligt Skatteverkets regler för 2026; material, maskiner och resor räknas inte som arbete; villkor på person, ägande, arbetsmoment och betalning måste uppfyllas; företaget ansöker efter betalning. Avsluta alltid ROT-text med att läsaren ska kontrollera aktuella regler hos Skatteverket.
4. **Produkter:** Nämn Pordrän och Isodrän som system, men ange bara allmänna principer. Hänvisa till tillverkarens monteringsanvisning/arbetsinstruktion för detaljer. Inga tekniska mått (tjocklek, lutning i procent, djup, dimensioner) som inte är välkänd allmänfakta; hellre "enligt systemanvisning/projektering".
5. **Säkerhet:** Rekommendera aldrig att läsaren gräver nära grund, själv ändrar ledningar, eller hanterar mögel i stor skala. Vid fara för liv: 112. Vid hälsobesvär: kontakta vården. Mögel: inga medicinska påståenden.
6. **Ingen skrämsel, inga löften.** Skriv "kan", "ofta", "beror på". Ingen diagnos på distans. Dränering löser inte allt: säg när annan åtgärd är bättre.
7. **Röst:** "vi" får användas sparsamt om hembesök och offert ("Vid ett hembesök går vi igenom …"). Inget påstående om vad företaget *har gjort*. Du-form till läsaren.
8. **Inga sökordsupprepningar.** Variera naturligt. Huvudfrasen får förekomma där den hör hemma.
9. **Länkar:** Endast interna Markdown-länkar med dessa mönster: `/tjanster/<slug>/`, `/guider/<slug>/`, `/ordbok/`, `/pris/`, `/garanti/`, `/boka-hembesok/`, `/omraden/`, `/exempel/` (fiktiva räkneexempel; beskriv dem alltid som fiktiva, återge inga belopp). Slugs måste finnas i `services.json` resp. `guides.json`. 2–5 naturliga länkar till tjänster (från briefens `services`), 1–2 till andra guider, med varierad ankartext. Länka inte i rubriker. Inga externa URL:er i text; källor hanteras via källkoder i metadata.
10. **Form:** Ren Markdown. Inga H1 (sidan har egen H1). Använd H2 för de huvudrubriker briefen anger (exakt text), H3 vid behov. Korta stycken, punktlistor bara när innehållet är en lista. Ingen HTML, inga emojis, inga tabeller över 4 kolumner.

## Filformat
Varje fil börjar med frontmatter där **varje rad är `nyckel: <JSON-värde>`** (strängar i dubbla citationstecken, JSON-escapade, allt på en rad):

```
---
seoTitle: "Max 60 tecken, unik, huvudfras först"
description: "140–160 tecken, unik meta description som besvarar frågan"
shortAnswer: "Direkt svar på sidans kärnfråga i 2–4 meningar (guider)."
faq: [{"q":"Fråga?","a":"Svar i 1–3 meningar."},{"q":"…","a":"…"}]
---
## Första H2
Brödtext …
```
Frontmatter-nycklar för **guider**: seoTitle, description, shortAnswer, faq (3–5 unika frågor, ej kopior av andra guider), `checklist` (valfritt: lista med strängar för DIY-guider).
Frontmatter-nycklar för **tjänster**: seoTitle, description, faq (använd briefens FAQ som grund, utöka till 3–5 med unika svar).
Bodyn ska aldrig börja med shortAnswer igen; shortAnswer visas av mallen före bodyn.

## Längd och kvalitet
- Guider: 800–1 200 ord body. Tjänster: 900–1 300 ord body.
- Varje H2 ska ha eget innehåll (mekanism, begränsningar, vad man kan kontrollera, när fackman behövs). Ta med osäkerhet och alternativ. Skriv så en kunnig hantverkare skulle godkänna: korrekt, sansad, konkret.
- Inkludera i guider alltid ett avsnitt som svarar på "När behövs fackman?" (som en av briefens H2 om den finns, annars som extra H2 sist).
- Avsluta inte med CTA eller sammanfattande reklam; mallen lägger till CTA och källor.
- Skriv unik text per fil. Återanvänd inte meningar mellan filer.

Skriv filerna med Write-verktyget. När du är klar, kör kontrollen:
`python3 /home/claude/dranering-helsingborg/scripts/check_copy.py <dina slugs>` (finns när du läser detta) och rätta alla fel. Rapportera kort: antal filer, ord per fil i snitt, och eventuella osäkra påståenden du markerat.

#!/usr/bin/env python3
"""Bygger src/data/products.json från produktlistorna i data-src/produkter/ (hämtade från Byggmax och K-Bygg 2026-12-05).
Titel, bild och länk kommer från återförsäljaren; kategori och beskrivning skrivs här utifrån produkttypen.
Länkarna får spårningsparametern utm_source. Kör: python3 scripts/build_products.py"""
import json, os, re, urllib.parse
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UTM = "utm_source=" + urllib.parse.quote("Dräneringhelsingborg-magniscale-affiliate")

def track(url):
    return url + ("&" if "?" in url else "?") + UTM

# (nyckelord i titel, kategori, beskrivning) – första träff gäller
RULES = [
    (r"badkar|inomhusavlopp|ht pp", "inomhus", "Avloppsdel för inomhusavlopp, till exempel vid badkar eller golvbrunn. Används inte för dränering runt grunden, men finns i samma sortiment."),
    (r"^(peh .*)?dränerings(rör|slang)|^dränrör", "ror", "Perforerat dräneringsrör som samlar upp vattnet runt husgrunden eller på tomten. Läggs i dränerande material med jämnt fall mot spolbrunnar och utlopp. Kontrollera dimensionen mot brunnar och kopplingar."),
    (r"^(markavloppsrör|rör kaczmarek|vägtrumma|dagvattenrör)", "markavlopp", "Tätt rör för markavlopp och dagvatten. Leder vatten från dräneringens brunnar och stuprören vidare till dagvattenledning, stenkista eller dike. Ringstyvhet som SN8 anger hur mycket marktryck röret tål."),
    (r"^stigarrör", "brunn", "Stigarrör som bygger upp brunnen till rätt höjd mellan brunnsbotten och locket."),
    (r"renstratt", "stupror", "Renstratt (lövsil) som monteras på stupröret och fångar löv och skräp innan vattnet når dagvattenledningen. Minskar risken för stopp i ledningar och brunnar."),
    (r"stenkista", "stupror", "Stenkista eller kassett som låter dagvatten från stuprör och dränering sjunka undan i marken på den egna tomten. Kräver jord som släpper igenom vatten och rätt avstånd till huset."),
    (r"fuktskydd|fuktisoler|membran", "fuktskydd", "Utvändigt fuktskydd för grundmuren. Mattan bildar en luftspalt mot muren så att fukt kan torka ut och vatten leds ner till dräneringsröret. Läggs från grundsulan upp till strax under marknivå."),
    (r"pordrän|dränkloss", "fuktskydd", "Dränerande och isolerande skiva för grundmuren. Leder bort vatten mot dräneringen och isolerar källarväggen samtidigt."),
    (r"thermodr|styrningsplugg", "fuktskydd", "Styrplugg för dränerande isolerskivor. Används för att fästa och placera skivorna rätt mot grundmuren."),
    (r"täcklist", "fuktskydd", "Täcklist som avslutar fuktskydd eller isolering upptill på grundmuren, så att vatten och smuts inte kommer in bakom skivan."),
    (r"duk|väv", "duk", "Fiberduk eller markduk som separerar jord från det dränerande materialet. Hindrar att finkornig jord slammar igen makadam och dräneringsrör, och förlänger dräneringens livslängd."),
    (r"galler|ränna|gavel|markränn|horisont utlopp|vertikalt utlopp|ändstycke.*(markränna|bielbet)|sandfång (base|self)", "ranna", "Del till markränna. Markrännor fångar ytvatten vid garageinfarter, uppfarter och altaner och leder det vidare till dagvattenledning eller brunn. Välj belastningsklass efter trafiken, till exempel A15 för gångytor och C250 där tyngre fordon kör."),
    (r"böj\b|böj |flexböj|rörböj", "delar", "Böj för att ändra riktning på ledningen, till exempel runt husets hörn eller ner i en brunn. Flexböjar kan ställas in steglöst mellan 0 och 90 grader."),
    (r"grenrör|t-rör", "delar", "Grenrör för att koppla ihop två ledningar, till exempel när stuprör eller en sidoledning ska anslutas till huvudledningen."),
    (r"muff|övergång|förminskning|anslutn|ändhuv", "delar", "Kopplingsdel för att skarva rör eller gå mellan olika dimensioner och rörtyper. Se till att muff och rör har samma ytterdiameter och system."),
    (r"propp|plugg dränering", "delar", "Propp för att täta en rörända eller ett oanvänt anslutningsställe, till exempel i dräneringens högsta punkt."),
    (r"anborrning", "delar", "Anborrningsmanschett för att ansluta ett rör i sidan av ett befintligt rör eller en brunn via ett borrat hål."),
    (r"glidmedel", "delar", "Glidmedel som gör det lättare att trä ihop rör och muffar med tätningsring utan att ringen skadas."),
    (r"lock|betäckning|teleskoprör", "brunn", "Lock eller betäckning till brunn. Skyddar brunnen och gör den åtkomlig för kontroll och spolning. Välj klass efter belastningen på ytan där brunnen sitter."),
    (r"brunn|spolrör|stigarrör|sandfång", "brunn", "Brunn för dränering eller dagvatten. Spol- och tillsynsbrunnar gör det möjligt att kontrollera och spola ledningen, och dagvattenbrunnar med sandfång fångar slam innan vattnet går vidare."),
    (r"dränerings(rör|slang)|dränrör|drän\. |dränering.*(rör|slang)|k2-dren|kokosfiber", "ror", "Perforerat dräneringsrör som samlar upp vattnet runt husgrunden eller på tomten. Läggs i dränerande material med jämnt fall mot spolbrunnar och utlopp. Kontrollera dimensionen mot brunnar och kopplingar."),
    (r"markavlopp|dagvattenrör|k2-kan|vägtrumma|kg pvc", "markavlopp", "Tätt rör för markavlopp och dagvatten. Leder vatten från dräneringens brunnar och stuprören vidare till dagvattenledning, stenkista eller dike. Ringstyvhet som SN8 anger hur mycket marktryck röret tål."),
]
CATS = {"ror": "Dräneringsrör och slang", "markavlopp": "Markavlopp och dagvattenrör", "delar": "Böjar, grenrör och kopplingar", "brunn": "Brunnar och lock",
        "ranna": "Markrännor och galler", "fuktskydd": "Fuktskydd och isolering för grundmur", "duk": "Markduk och fiberduk", "stupror": "Stuprör, renstrattar och stenkistor", "inomhus": "Inomhusavlopp"}
BRANDS = ["Pipelife", "Wavin", "Uponor", "Terana", "Tolago", "Gelia", "ACO", "GOP", "Kaczmarek", "Stora-Drän", "Trebolit", "Unipak", "GEO&TEX 2000", "Wijo", "IFÖ", "Bielbet", "MR Flowout", "Dura-Line", "Jackon", "Benders", "Ibeco"]

def classify(title):
    t = title.lower()
    for pat, cat, desc in RULES:
        if re.search(pat, t): return cat, desc
    return "delar", "Tillbehör till dränering och markavlopp."

def brand_of(title, first=None):
    if first:
        return next((b for b in BRANDS if b.lower() == first.lower()), first)
    for b in BRANDS:
        if b.lower().replace("-", "") in title.lower().replace("-", ""): return b
    return None

out = []
for it in json.load(open(f"{R}/data-src/produkter/byggmax.json", encoding="utf-8")):
    lines = [l.strip() for l in it["text"].split("\n") if l.strip()]
    lines = [l for l in lines if not re.match(r"^(FRÅN|Pris |[\d ,.]+$|KR$|Endast online|\+\d)", l)]
    brand = None
    if len(lines) > 1 and lines[0].isupper() and lines[0].split()[0].lower() in lines[1].lower(): brand, lines = lines[0].title().replace("Geo&Tex", "GEO&TEX"), lines[1:]
    title = lines[0]; variant = lines[1] if len(lines) > 1 and not lines[1].startswith("Finns i flera") else ""
    cat, desc = classify(title + " " + variant)
    img = it.get("img")
    out.append({"retailer": "Byggmax", "title": title, "variant": variant, "brand": brand_of(title, brand), "url": track(it["href"]), "img": img, "cat": cat, "desc": desc})
for it in json.load(open(f"{R}/data-src/produkter/kbygg.json", encoding="utf-8")):
    title = re.sub(r"\s+", " ", it["name"]).strip()
    cat, desc = classify(title)
    img = it["img"].replace("h=152", "h=240").replace("w=215", "w=320") if it.get("img") else None
    out.append({"retailer": "K-Bygg", "title": title, "variant": "", "brand": brand_of(title), "url": track(it["url"]), "img": img, "cat": cat, "desc": desc})
for i, p in enumerate(out): p["id"] = f"p{i + 1}"
json.dump({"cats": CATS, "fetched": "2026-12-05", "products": out}, open(f"{R}/src/data/products.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
from collections import Counter
print(len(out), Counter(p["cat"] for p in out), Counter(p["retailer"] for p in out))

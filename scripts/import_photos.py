#!/usr/bin/env python3
"""Importerar foton ur bildpaketet (data-src/bildpaket/) till sajten.
- src/data/photos.json      : metadata för använda foton (alt, bildtext, licens, kreditering, varianter)
- src/data/page-photos.json : sida → foto-id:n (paketets koppling + kompletterad efter ämne)
- public/bilder/foto/       : endast filer för använda foton
Regler (BILDSTRATEGI.md): varje foto högst 2 redaktionella användningar; inga foton från andra namngivna orter;
ortssidor får bara neutrala motiv (ingen skada/översvämning)."""
import json, os, re, shutil, glob, zlib
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PKG = os.environ.get("BILDPAKET", f"{R}/data-src/bildpaket")
P = json.load(open(f"{PKG}/photos.json", encoding="utf-8")); byId = {p["id"]: p for p in P}
PI = json.load(open(f"{PKG}/page-images.json", encoding="utf-8"))
EXCLUDE = {"dagvattendamm-lund", "dagvatten-ystad", "varflod-gotland", "gullbergsan-oversvamning"}
NEUTRAL_BAD = {"skyfall", "oversvamning", "fukt", "saltutfallning"}
MAX_USES, PER_PAGE = 2, 2

pages = []
for kind, base in (("services", "tjanster"), ("guides", "guider")):
    for f in sorted(glob.glob(f"{R}/src/content/{kind}/*.md")):
        slug = os.path.basename(f)[:-3]; t = open(f, encoding="utf-8").read()
        title = json.loads(re.search(r"^title: (.*)$", t, re.M).group(1))
        pages.append((f"/{base}/{slug}/", f"{slug} {title}".lower()))
extra = {  # sidor utanför paketets koppling (valda manuellt efter motiv)
 "/": ["byggrop-bottenplatta"], "/pris/": ["jcb-tradgard"], "/om-oss/": ["minigravmaskin-kubota", "gravlastare-villa"],
 "/foretag-och-brf/": ["regnbadd-blommor"], "/garanti/": ["rorkamera"],
 "/guider/unken-lukt-kallare/": ["fuktflack-fonsterbank", "fuktmatare-vagg"],
 "/guider/fukt-i-kallargolv/": ["kallarnedgang-vatten", "fuktmatare"],
 "/guider/vatten-pa-kallargolvet/": ["kallarnedgang-vatten", "stupror-stankplatta"],
 "/guider/forbered-hembesok/": ["dranering-rundt-hus", "kallarvagg-frilagd"],
 "/guider/garanti-dranering/": ["igensatt-ror-dike", "byggrop-villaomrade"],
 "/guider/underhall-marksten/": ["markvibrator-marksten", "markvibrator-galler"],
 "/guider/dranera-vinter/": ["stupror-istapp", "block-schakt"],
 "/guider/dagvatten-nsva-helsingborg/": ["sandfang-lock", "dagvattengaller-lov"],
 "/guider/dranering-odakra-paarp/": ["lera-torksprickor", "moran-narbild"],
 "/guider/markforhallanden-helsingborg/": ["block-schakt", "grundvattenror"],
 "/guider/skyfall-helsingborg/": ["skyfall-villa-tradgard", "vatten-tomt-regn"],
 "/guider/marklov-ledningskollen-helsingborg/": ["minigravmaskin-villagata", "schakt-slant"],
 "/guider/dranera-hus-raa-ramlosa/": ["fuktskydd-grundmur", "trahus-stupror-tradgard"],
}
areas = json.load(open(f"{R}/src/data/areas.json", encoding="utf-8"))
NEUTRAL = ["hangranna-tegelhus", "hangranna-trahus", "makadam-hogar", "draneringsror-gul-rulle", "gravmaskin-hack",
           "minigravmaskin-slant", "hangranna-igenvuxen", "makadam-tumstock", "ror-utlopp-gras", "hus-krypgrund",
           "lera-torksprickor", "moran-narbild", "grushog-tomt", "tradgard-skane", "vatten-tomt-regn"]
for a, pid in zip(areas, NEUTRAL): extra[f"/omraden/{a['slug']}/"] = [pid]

KW = {"kallar": ["fukt", "kallare", "grund"], "fukt": ["fukt", "inspektion"], "salt": ["saltutfallning", "fukt"], "mogel": ["fukt"],
      "kondens": ["fukt", "inspektion"], "avfuktare": ["fukt"], "luftfuktighet": ["inspektion", "fukt"], "inspektera": ["inspektion", "ror"],
      "skyfall": ["skyfall", "dagvatten"], "oversvam": ["skyfall", "oversvamning"], "backventil": ["skyfall", "ror"], "forsakring": ["skyfall"],
      "grasmatta": ["tradgard", "dranering"], "tomt": ["tradgard", "dagvatten"], "garage": ["dagvatten", "brunn"], "uppfart": ["marksten", "packning"],
      "sprick": ["grund", "mark"], "sattning": ["grund", "mark", "packning"], "dranering": ["dranering", "schakt"], "dranera": ["dranering", "schakt"],
      "stupror": ["stupror"], "brunn": ["brunn", "dagvatten"], "marksten": ["marksten", "packning"], "stensattning": ["marksten"], "stodmur": ["stodmur", "grund"],
      "isoler": ["isolering", "fuktskydd"], "fuktskydd": ["fuktskydd", "isolering"], "makadam": ["grus", "material"], "markduk": ["material", "markduk"],
      "pump": ["brunn", "ror"], "ror": ["ror", "dranering"], "pris": ["gravmaskin", "schakt"], "kostar": ["gravmaskin", "schakt"], "offert": ["gravmaskin"],
      "rot": ["gravmaskin"], "meter": ["schakt", "dranering"], "vinter": ["vinter", "schakt"], "pordran": ["fuktskydd", "isolering"], "isodran": ["fuktskydd"],
      "knoppmatta": ["fuktskydd", "material"], "stenkista": ["magasin", "dagvatten"], "kassett": ["magasin"], "dagvatten": ["dagvatten", "brunn"],
      "garanti": ["inspektion"], "lang tid": ["schakt", "gravmaskin"], "hur gar": ["schakt", "gravmaskin"], "forvar": ["fukt"], "va-": ["ror", "schakt"],
      "ledning": ["ror", "schakt"], "mark": ["schakt", "gravmaskin"], "grund": ["grund", "schakt"], "pool": ["schakt", "gravmaskin"], "berg": ["berg"],
      "tradgard": ["tradgard", "aterstallning"], "tomtplanering": ["tradgard", "grus"], "hembesok": ["inspektion", "hus"], "skotsel": ["underhall"], "rensa": ["underhall", "stupror"]}
def norm(s): return s.translate(str.maketrans("åäöé", "aaoe"))

assign = {}; uses = {}
def use(path, pid):
    if pid in EXCLUDE or pid not in byId or uses.get(pid, 0) >= MAX_USES or pid in assign.get(path, []): return False
    assign.setdefault(path, []).append(pid); uses[pid] = uses.get(pid, 0) + 1; return True
for path, ids in extra.items():
    for pid in ids: use(path, pid)
for path, _ in pages:                       # 1) paketets koppling
    v = PI.get(path, {})
    for pid in ([v["hero"]] if v.get("hero") else []) + v.get("inline", []):
        if len(assign.get(path, [])) < PER_PAGE: use(path, pid)
for path, text in pages:                    # 2) komplettera efter ämne
    want = [t for k, ts in KW.items() if k in norm(text) for t in ts]
    while len(assign.get(path, [])) < PER_PAGE:
        cands = sorted((p for p in P if p["id"] not in EXCLUDE and uses.get(p["id"], 0) < MAX_USES and p["id"] not in assign.get(path, [])),
                       key=lambda p: (-sum(w in p["tags"] for w in want), uses.get(p["id"], 0), zlib.crc32((path + p["id"]).encode())))
        if not cands or not use(path, cands[0]["id"]): break
for path, ids in assign.items():
    if path.startswith("/omraden/"): assert not (set(byId[ids[0]]["tags"]) & NEUTRAL_BAD), path

used = sorted({i for ids in assign.values() for i in ids})
KEEP = ["id", "alt", "caption", "width", "height", "color", "variants", "creator", "license", "licenseUrl", "sourceUrl", "title", "credit", "attributionRequired", "shareAlike", "modifications", "retrieved"]
json.dump([{k: byId[i][k] for k in KEEP if k in byId[i]} for i in used], open(f"{R}/src/data/photos.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
json.dump(dict(sorted(assign.items())), open(f"{R}/src/data/page-photos.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
dst = f"{R}/public/bilder/foto"; shutil.rmtree(dst, ignore_errors=True); os.makedirs(dst)
n = b = 0
for i in used:
    for v in byId[i]["variants"]:
        shutil.copy(f"{PKG}/foto{v['file'].replace('/bilder/foto', '')}", dst); n += 1; b += v["bytes"]
print(f"{len(used)} foton på {len(assign)} sidor, {n} filer ({b/1e6:.1f} MB). Sidor utan foto: {[p for p, _ in pages if p not in assign]}")

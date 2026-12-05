#!/usr/bin/env python3
"""Slår ihop briefar (data-src) och författad text (content-src) till src/content/*.
Allt får status draft: endast människor (fackgranskare) ändrar status i frontmatter/reviews.json."""
import json, os, re, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
J = lambda p: json.load(open(f"{R}/{p}", encoding="utf-8"))
guides, services = J("data-src/guides.json"), J("data-src/services.json")
reviews = J("data-src/reviews.json") if os.path.exists(f"{R}/data-src/reviews.json") else {}
offers = J("data-src/offers.json") if os.path.exists(f"{R}/data-src/offers.json") else {}
FORM_SERVICES = {"dranering","kallardranering","fuktskydd","tomtdranering","dagvatten","stenkista","oversvamningsskydd","va-arbeten","markarbeten","husgrunder"}
ROT_SERVICES = {"dranering","kallardranering","fuktskydd","va-arbeten","tomtdranering","dagvatten","husgrunder"}

def offer_md(slug, name):
    """Säljande inledning (ägarens ton, 2026-12-05) före faktatexten."""
    o = offers.get(slug)
    if not o: return ""
    c = o["close"]; href = f"/boka-hembesok/?tjanst={slug}" if slug in FORM_SERVICES else "/boka-hembesok/"
    bullets = ["**Kostnadsfritt hembesök** där vi bedömer förutsättningarna på plats.",
               "**Fast pris** i en skriftlig offert – inga överraskningar."]
    if slug in ROT_SERVICES: bullets.append("**Vi sköter ROT-avdraget** åt dig när villkoren är uppfyllda.")
    bullets += ["**Garanti 10–15 år** beroende på arbete och material.",
                "**En kontakt hela vägen** – vi projektleder med egna maskiner och certifierade underentreprenörer med ID06 och Säker Vatten-behörighet."]
    return (f"## Därför väljer du oss för {c} i Helsingborg\n\n{o['offer']}\n\n"
            f"Alla i vårt team är utbildade för att hantera alla delar av {c}, och vi garanterar att arbetet utförs professionellt, "
            f"till konkurrenskraftiga priser och enligt rådande branschstandard.\n\n"
            + "\n".join(f"- {b}" for b in bullets) +
            f"\n\nVälj oss som det pålitliga valet för {c} i Helsingborg. [Boka ett kostnadsfritt hembesök]({href}) så återkommer vi inom 48 timmar.\n\n")

def split(path):
    t = open(path, encoding="utf-8").read()
    m = re.match(r"^---\n(.*?)\n---\n(.*)$", t, re.S)
    fm = {}
    for line in m.group(1).split("\n"):
        k, _, v = line.partition(": "); fm[k.strip()] = json.loads(v)
    return fm, m.group(2).strip() + "\n"

def write(kind, slug, fm, body):
    os.makedirs(f"{R}/src/content/{kind}", exist_ok=True)
    lines = [f"{k}: {json.dumps(v, ensure_ascii=False)}" for k, v in fm.items()]
    open(f"{R}/src/content/{kind}/{slug}.md", "w", encoding="utf-8").write("---\n" + "\n".join(lines) + "\n---\n" + body)

def related(g):
    sc = []
    for o in guides:
        if o["slug"] == g["slug"]: continue
        s = len(set(o["services"]) & set(g["services"])) * 2 + (3 if o["category"] == g["category"] else 0)
        sc.append((-s, o["slug"]))
    return [s for _, s in sorted(sc)[:2]]

missing = []
for g in guides:
    p = f"{R}/content-src/guides/{g['slug']}.md"
    if not os.path.exists(p): missing.append(g["slug"]); continue
    fm, body = split(p)
    out = {"title": g["title"], "slug": g["slug"], "category": g["category"], "intent": g["intent"],
           "seoTitle": fm["seoTitle"], "description": fm["description"], "shortAnswer": fm["shortAnswer"],
           "outline": g["outline"], "serviceIds": g["services"], "glossaryIds": g["glossaryIds"], "sources": g["sources"],
           "image": g["image"], "cta": g["cta"], "faq": fm["faq"], "checklist": fm.get("checklist", []),
           "relatedGuides": related(g), "author": "Dränering Helsingborg", "reviewer": reviews.get(g["slug"], {}).get("reviewer"),
           "draftedAt": "2026-12-04", "publishedAt": reviews.get(g["slug"], {}).get("publishedAt"),
           "status": reviews.get(g["slug"], {}).get("status", "draft")}
    write("guides", g["slug"], out, body)
for s in services:
    p = f"{R}/content-src/services/{s['slug']}.md"
    if not os.path.exists(p): missing.append(s["slug"]); continue
    fm, body = split(p)
    out = {"title": s["name"], "slug": s["slug"], "seoTitle": fm["seoTitle"], "description": fm["description"],
           "intro": offers.get(s["slug"], {}).get("intro", s["intro"]), "symptoms": s["symptoms"], "steps": s["steps"], "faq": fm["faq"],
           "relatedServices": s["relatedServices"], "sources": s["sources"], "image": s["image"],
           "core": s["slug"] in ("dranering","kallardranering","fuktskydd","tomtdranering","dagvatten","stenkista","oversvamningsskydd","va-arbeten","markarbeten","husgrunder"),
           "reviewer": reviews.get(s["slug"], {}).get("reviewer"), "reviewedAt": reviews.get(s["slug"], {}).get("reviewedAt"), "status": reviews.get(s["slug"], {}).get("status", "draft")}
    write("services", s["slug"], out, offer_md(s["slug"], s["name"]) + body)
print("Genererat. Saknar text för:", ", ".join(missing) or "inget")

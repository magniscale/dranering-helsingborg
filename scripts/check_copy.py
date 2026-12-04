#!/usr/bin/env python3
"""Kontrollerar författade textfiler i content-src/ mot briefar och faktaregler.
Användning: check_copy.py <slug> [<slug> ...]   (eller --all)
"""
import json, re, sys, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
guides = {g["slug"]: g for g in json.load(open(f"{ROOT}/data-src/guides.json"))}
services = {s["slug"]: s for s in json.load(open(f"{ROOT}/data-src/services.json"))}

FORBIDDEN = [
    (r"\bgratis\b|kostnadsfri|utan kostnad", "utfästelse om kostnadsfritt"),
    (r"garanterar|garanterad|garanti på \d|\d+ års garanti", "garantiutfästelse"),
    (r"certifierad|auktoriserad|godkänd av", "påhittad certifiering"),
    (r"\b\d{1,3}(?: \d{3})* ?(kr|kronor|:-)", "prisangivelse (endast ROT-beloppen 50 000 kr tillåts)"),
    (r"våra kunder|nöjda kunder|vi har dränerat|vi har utfört|års erfarenhet", "påhittad referens/erfarenhet"),
    (r"https?://", "extern URL i text"),
    (r"^# ", "H1 i body"),
    (r"<[a-z]+[ >/]", "HTML i body"),
]
LINK = re.compile(r"\]\((/[^)]*)\)")


def parse(path):
    txt = open(path, encoding="utf-8").read()
    m = re.match(r"^---\n(.*?)\n---\n(.*)$", txt, re.S)
    if not m:
        raise ValueError("saknar frontmatter")
    fm = {}
    for line in m.group(1).split("\n"):
        k, _, v = line.partition(": ")
        fm[k.strip()] = json.loads(v)
    return fm, m.group(2)


def check(kind, slug):
    errs = []
    path = f"{ROOT}/content-src/{kind}/{slug}.md"
    if not os.path.exists(path):
        return [f"{slug}: filen saknas"]
    try:
        fm, body = parse(path)
    except Exception as e:  # noqa
        return [f"{slug}: frontmatter-fel: {e}"]
    brief = (guides if kind == "guides" else services)[slug]
    for k in ("seoTitle", "description", "faq") + (("shortAnswer",) if kind == "guides" else ()):
        if k not in fm or not fm[k]:
            errs.append(f"{slug}: saknar {k}")
    if len(fm.get("seoTitle", "")) > 60:
        errs.append(f"{slug}: seoTitle {len(fm['seoTitle'])} tecken (>60)")
    d = len(fm.get("description", ""))
    if not 120 <= d <= 165:
        errs.append(f"{slug}: description {d} tecken (mål 140–160)")
    faq = fm.get("faq", [])
    if not 3 <= len(faq) <= 6 or any(not (x.get("q") and x.get("a")) for x in faq):
        errs.append(f"{slug}: faq ska ha 3–6 poster med q och a")
    words = len(re.findall(r"\w+", body))
    lo, hi = (700, 1500) if kind == "guides" else (800, 1600)
    if not lo <= words <= hi:
        errs.append(f"{slug}: {words} ord (mål {lo}–{hi})")
    h2 = re.findall(r"^## (.+)$", body, re.M)
    want = brief["outline"] if kind == "guides" else brief["headings"]
    for w in want:
        if w not in h2:
            errs.append(f"{slug}: saknar H2 '{w}'")
    for pat, msg in FORBIDDEN:
        for m in re.finditer(pat, body + " " + json.dumps(fm, ensure_ascii=False), re.I | re.M):
            ctx = m.group(0)
            if "kr" in msg and "50 000" in (body[max(0, m.start() - 3): m.end() + 3]):
                continue
            errs.append(f"{slug}: {msg}: '{ctx}'")
    for href in LINK.findall(body):
        mm = re.match(r"^/(tjanster|guider)/([a-z0-9-]+)/$", href)
        if mm:
            pool = services if mm.group(1) == "tjanster" else guides
            if mm.group(2) not in pool:
                errs.append(f"{slug}: länk till okänd sida {href}")
        elif href not in ("/ordbok/", "/pris/", "/garanti/", "/boka-hembesok/", "/omraden/", "/exempel/"):
            errs.append(f"{slug}: otillåten länk {href}")
    nlinks = len(LINK.findall(body))
    if nlinks < 3:
        errs.append(f"{slug}: bara {nlinks} interna länkar (mål 3–7)")
    return errs


if __name__ == "__main__":
    args = sys.argv[1:]
    all_errs, n = [], 0
    targets = []
    if args == ["--all"]:
        targets = [("guides", s) for s in guides] + [("services", s) for s in services]
    else:
        for s in args:
            if s in guides:
                targets.append(("guides", s))
            elif s in services:
                targets.append(("services", s))
            else:
                all_errs.append(f"okänd slug {s}")
    for kind, s in targets:
        e = check(kind, s)
        all_errs += e
        n += 1
    print(f"Kontrollerade {n} filer, {len(all_errs)} problem")
    for e in all_errs:
        print(" -", e)
    sys.exit(1 if all_errs else 0)

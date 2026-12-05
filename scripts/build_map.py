#!/usr/bin/env python3
"""Ritar kartorna:
  public/karta-helsingborg.svg  – översikt: Helsingborg och grannkommunerna där vi arbetar, med alla orter.
  public/kartor/<slug>.svg      – en karta per ortsida där orten (eller kommunen) är markerad.
  src/data/maps.json            – mått per karta (för width/height i <img>).
Källor: data-src/geo/kommuner-nordvastskane.geojson (Valmyndigheten via okfse/sweden-geojson, förenklad)
och data-src/geo/orter.json (GeoNames CC BY 4.0 / Wikipedia). Kör: python3 scripts/build_map.py"""
import json, math, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
geo = json.load(open(f"{R}/data-src/geo/kommuner-nordvastskane.geojson", encoding="utf-8"))
orter = json.load(open(f"{R}/data-src/geo/orter.json", encoding="utf-8"))["orter"]
areas = json.load(open(f"{R}/src/data/areas.json", encoding="utf-8"))
L = json.load(open(f"{R}/src/data/area-local.json", encoding="utf-8")); local, KOM = L["orter"], L["kommuner"]
FEAT = {f["properties"]["kom_namn"]: f for f in geo["features"]}
SERVED = ["Helsingborg", "Höganäs", "Ängelholm", "Åstorp", "Bjuv", "Landskrona"]
FONT = 'font-family="Arial,Liberation Sans,Helvetica,sans-serif"'
INK, BLUE, RED, SEA, LAND, LINE, MUTED = "#132D45", "#006BB1", "#E10F21", "#E6F2F8", "#F5F7F7", "#C9D6DE", "#6B7F8E"

def rings(g):
    return [g["coordinates"][0]] if g["type"] == "Polygon" else [p[0] for p in g["coordinates"]]

def bbox(names):
    pts = [p for n in names for r in rings(FEAT[n]["geometry"]) for p in r]
    return min(p[0] for p in pts), max(p[0] for p in pts), min(p[1] for p in pts), max(p[1] for p in pts)

def esc(s): return s.replace("&", "&amp;").replace("<", "&lt;")

def render(names, title, W=760, pad=(0.06, 0.04), highlight=(), focus=None, labels="all", extra_pad_w=0.0, km_bar=5):
    lon0, lon1, lat0, lat1 = bbox(names)
    k = math.cos(math.radians((lat0 + lat1) / 2))
    X0, X1 = lon0 - pad[0] - extra_pad_w, lon1 + pad[0]
    Y0, Y1 = lat0 - pad[1], lat1 + pad[1]
    s = W / ((X1 - X0) * k); H = round((Y1 - Y0) * s)
    P = lambda lon, lat: (round((lon - X0) * k * s, 1), round((Y1 - lat) * s, 1))
    path = lambda r: "M" + "L".join(f"{x} {y}" for x, y in (P(*p) for p in r)) + "Z"
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" role="img" {FONT}>', f"<title>{esc(title)}</title>",
           f'<rect width="{W}" height="{H}" fill="{SEA}"/>']
    vis = {n for n in FEAT if not (bbox([n])[0] > X1 or bbox([n])[1] < X0 or bbox([n])[2] > Y1 or bbox([n])[3] < Y0)}
    for n, f in FEAT.items():  # land
        if n not in vis: continue
        hi = n in highlight
        out.append(f'<path d="{"".join(path(r) for r in rings(f["geometry"]))}" fill="{"#FFFFFF" if hi else LAND}" stroke="{INK if hi else LINE}" stroke-width="{2.4 if hi else 1.2}" stroke-linejoin="round"/>')
    # kommunnamn för grannar som inte är markerade
    for n, f in FEAT.items():
        if n in highlight or n not in vis: continue
        a, b, c, d = bbox([n]); x, y = P((a + b) / 2, (c + d) / 2)
        if 30 < x < W - 30 and 20 < y < H - 10 and not (x > W - 200 and y > H - 50):
            out.append(f'<text x="{x}" y="{y}" font-size="13" fill="{MUTED}" text-anchor="middle">{n}</text>')
    for slon, slat in ((12.6, 55.95), (12.5, 56.1), (12.86, 55.6)):
        sx, sy = P(slon, slat)
        if 60 < sx < W - 60 and 30 < sy < H - 30: break
    else: sx = -1
    if sx > 0: out.append(f'<text x="{sx}" y="{sy}" font-size="16" font-style="italic" fill="{BLUE}" text-anchor="middle" letter-spacing="2">Öresund</text>')
    for o in orter:
        x, y = P(o["lng"], o["lat"])
        if not (0 <= x <= W and 0 <= y <= H): continue
        slug = o.get("slug"); isf = focus and slug == focus
        if o.get("main"):
            out.append(f'<circle cx="{x}" cy="{y}" r="{6 if focus else 7}" fill="{INK if focus else RED}" stroke="#fff" stroke-width="2"/>')
            out.append(f'<text x="{x + 11}" y="{y + 6}" font-size="{15 if focus else 18}" font-weight="700" fill="{INK}" paint-order="stroke" stroke="#fff" stroke-width="4">Helsingborg</text>')
        elif isf:
            out.append(f'<circle cx="{x}" cy="{y}" r="22" fill="{RED}" fill-opacity=".16"/><circle cx="{x}" cy="{y}" r="9" fill="{RED}" stroke="#fff" stroke-width="2.5"/>')
            anchor, dx = ("end", -16) if x > W * 0.62 else ("start", 16)
            out.append(f'<text x="{x + dx}" y="{y + 7}" font-size="21" font-weight="700" fill="{INK}" text-anchor="{anchor}" paint-order="stroke" stroke="#fff" stroke-width="5">{esc(o["name"])}</text>')
        else:
            out.append(f'<circle cx="{x}" cy="{y}" r="{4 if focus else 5}" fill="{MUTED if focus else BLUE}" stroke="#fff" stroke-width="1.5"/>')
            if labels == "all":
                anchor, dx = ("end", -9) if o.get("left") else ("start", 9)
                out.append(f'<text x="{x + dx}" y="{y + o.get("dy", 5)}" font-size="14" font-weight="700" fill="{INK}" text-anchor="{anchor}" paint-order="stroke" stroke="#fff" stroke-width="3.5">{esc(o["name"])}</text>')
    km = km_bar / 111.32 * s
    out.append(f'<g transform="translate({W - 30 - km:.1f},{H - 22})"><path d="M0 0h{km:.1f}" stroke="{INK}" stroke-width="2"/><path d="M0 -5v10M{km:.1f} -5v10" stroke="{INK}" stroke-width="2"/><text x="{km / 2:.1f}" y="-8" font-size="12" fill="{INK}" text-anchor="middle">{km_bar} km</text></g>')
    out.append("</svg>\n")
    return "".join(out), W, H

sizes = {}
svg, W, H = render(SERVED, "Karta över Helsingborg och grannkommunerna där vi arbetar", highlight=SERVED, pad=(0.05, 0.03), km_bar=10)
open(f"{R}/public/karta-helsingborg.svg", "w", encoding="utf-8").write(svg); sizes["_overview"] = [W, H]
os.makedirs(f"{R}/public/kartor", exist_ok=True)
for a in areas:
    kom = local[a["slug"]]["kommun"]
    if kom == "Helsingborg":
        svg, W, H = render(["Helsingborg"], f"Karta: {a['name']} i Helsingborgs kommun", highlight=["Helsingborg"], focus=a["slug"], labels="none", extra_pad_w=0.12)
    else:
        svg, W, H = render([kom], f"Karta: {a['name']} i {KOM[kom]['name']}", highlight=[kom], focus=a["slug"], labels="none", pad=(0.08, 0.05))
    open(f"{R}/public/kartor/{a['slug']}.svg", "w", encoding="utf-8").write(svg); sizes[a["slug"]] = [W, H]
json.dump(sizes, open(f"{R}/src/data/maps.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print({k: v for k, v in sizes.items()})

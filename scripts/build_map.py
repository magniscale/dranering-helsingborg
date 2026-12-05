#!/usr/bin/env python3
"""Ritar public/karta-helsingborg.svg: Helsingborgs kommun med orter, grannkommuner och Öresund.
Källor: data-src/geo/kommuner-nordvastskane.geojson (Valmyndigheten via okfse/sweden-geojson, förenklad)
och data-src/geo/orter.json (GeoNames CC BY 4.0 / Wikipedia). Kör: python3 scripts/build_map.py"""
import json, math, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
geo = json.load(open(f"{R}/data-src/geo/kommuner-nordvastskane.geojson", encoding="utf-8"))
orter = json.load(open(f"{R}/data-src/geo/orter.json", encoding="utf-8"))["orter"]

def rings(g):
    return [g["coordinates"][0]] if g["type"] == "Polygon" else [p[0] for p in g["coordinates"]]

hbg = next(f for f in geo["features"] if f["properties"]["kom_namn"] == "Helsingborg")
pts = [p for r in rings(hbg["geometry"]) for p in r]
lon0, lon1 = min(p[0] for p in pts), max(p[0] for p in pts)
lat0, lat1 = min(p[1] for p in pts), max(p[1] for p in pts)
k = math.cos(math.radians((lat0 + lat1) / 2))
W = 760; pad_x, pad_y = 0.22, 0.07           # marginal i grader (väst = Öresund)
X0, X1 = lon0 - pad_x, lon1 + 0.08
Y0, Y1 = lat0 - pad_y * 0.6, lat1 + pad_y * 0.6
s = W / ((X1 - X0) * k); H = round((Y1 - Y0) * s)
P = lambda lon, lat: (round((lon - X0) * k * s, 1), round((Y1 - lat) * s, 1))
path = lambda r: "M" + "L".join(f"{x} {y}" for x, y in (P(*p) for p in r)) + "Z"

out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" role="img" font-family="Arial,Liberation Sans,Helvetica,sans-serif">',
       '<title>Karta över Helsingborgs kommun med orterna där vi arbetar</title>',
       f'<rect width="{W}" height="{H}" fill="#E6F2F8"/>']
# Grannkommuner (land) och namn
for f in geo["features"]:
    n = f["properties"]["kom_namn"]
    if n == "Helsingborg": continue
    out.append(f'<path d="{"".join(path(r) for r in rings(f["geometry"]))}" fill="#F5F7F7" stroke="#C9D6DE" stroke-width="1.2"/>')
# Helsingborg
out.append(f'<path d="{"".join(path(r) for r in rings(hbg["geometry"]))}" fill="#FFFFFF" stroke="#132D45" stroke-width="2.4" stroke-linejoin="round"/>')
for n, lon, lat in [("Höganäs", 12.62, 56.215), ("Ängelholm", 12.86, 56.215), ("Åstorp", 12.97, 56.13), ("Bjuv", 12.96, 56.06), ("Landskrona", 12.86, 55.915)]:
    x, y = P(lon, lat)
    if 10 < x < W - 40 and 14 < y < H - 6:
        out.append(f'<text x="{x}" y="{y}" font-size="13" fill="#6B7F8E" text-anchor="middle">{n}</text>')
x, y = P(lon0 - 0.12, (lat0 + lat1) / 2)
out.append(f'<text x="{x}" y="{y}" font-size="16" font-style="italic" fill="#006BB1" text-anchor="middle" letter-spacing="2">Öresund</text>')
# Orter
for o in orter:
    x, y = P(o["lng"], o["lat"])
    if o.get("main"):
        out.append(f'<circle cx="{x}" cy="{y}" r="7" fill="#E10F21" stroke="#fff" stroke-width="2"/>')
        out.append(f'<text x="{x + 12}" y="{y + 6}" font-size="18" font-weight="700" fill="#132D45" paint-order="stroke" stroke="#fff" stroke-width="4">Helsingborg</text>')
    else:
        anchor, dx = ("end", -9) if o["slug"] in ("hittarp-larod", "raa", "rydeback") else ("start", 9)
        dy = {"gantofta": 12, "barslov": -2}.get(o["slug"], 5)
        out.append(f'<circle cx="{x}" cy="{y}" r="5" fill="#006BB1" stroke="#fff" stroke-width="1.5"/>')
        out.append(f'<text x="{x + dx}" y="{y + dy}" font-size="14" font-weight="700" fill="#132D45" text-anchor="{anchor}" paint-order="stroke" stroke="#fff" stroke-width="3.5">{o["name"]}</text>')
# Skala (5 km)
km = 5 / (111.32 * k) * k * s
out.append(f'<g transform="translate({W - 30 - km:.1f},{H - 22})"><path d="M0 0h{km:.1f}" stroke="#132D45" stroke-width="2"/><path d="M0 -5v10M{km:.1f} -5v10" stroke="#132D45" stroke-width="2"/><text x="{km / 2:.1f}" y="-8" font-size="12" fill="#132D45" text-anchor="middle">5 km</text></g>')
out.append("</svg>\n")
svg = "".join(out)
open(f"{R}/public/karta-helsingborg.svg", "w", encoding="utf-8").write(svg)
print(f"karta-helsingborg.svg {W}x{H}, {len(svg)} byte")

// Länk- och sidrapport över dist/: kräver att `astro build` körts.
import { readdirSync, readFileSync, statSync, existsSync, writeFileSync, mkdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
const R = new URL("../", import.meta.url).pathname, D = R + "dist/";
if (!existsSync(D)) { console.error("dist/ saknas – kör astro build först"); process.exit(1); }
const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(d + f).isDirectory() ? walk(d + f + "/") : [d + f]));
const files = walk(D), pages = files.filter((f) => f.endsWith(".html"));
const urlOf = (f: string) => "/" + f.slice(D.length).replace(/index\.html$/, "").replace(/^404\.html$/, "404.html");
const known = new Set(pages.map(urlOf)), inbound = new Map<string, number>(); const broken: string[] = []; const heavy: string[] = [];
for (const p of pages) {
  const html = readFileSync(p, "utf8"); const gz = gzipSync(html).length; if (gz > 70 * 1024 && !p.includes("ordbok")) heavy.push(`${urlOf(p)} ${Math.round(gz / 1024)} kB gzip`);
  if ((html.match(/<h1[ >]/g) ?? []).length !== 1 && !p.endsWith("404.html")) broken.push(`${urlOf(p)}: ${(html.match(/<h1[ >]/g) ?? []).length} H1`);
  for (const m of html.matchAll(/href="(\/[^"#?]*)(?:[#?][^"]*)?"/g)) { const h = m[1]; inbound.set(h, (inbound.get(h) ?? 0) + 1);
    if (!known.has(h) && !existsSync(D + h.slice(1)) && !h.startsWith("/api/")) broken.push(`${urlOf(p)} -> ${h}`); }
}
const orphans = [...known].filter((u) => u !== "/" && !inbound.has(u) && u !== "/404.html" && u !== "/tack/");
mkdirSync(R + "reports", { recursive: true });
const rep = { pages: pages.length, broken, orphans, heavy }; writeFileSync(R + "reports/links.json", JSON.stringify(rep, null, 2));
console.log(`Sidor: ${pages.length}, trasiga länkar/H1: ${broken.length}, föräldralösa: ${orphans.length}, för tunga: ${heavy.length}`);
broken.slice(0, 30).forEach((b) => console.log(" -", b));
process.exit(broken.length ? 1 : 0);

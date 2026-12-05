// Länk- och sidrapport över dist/: kräver att `astro build` körts.
import { readdirSync, readFileSync, statSync, existsSync, writeFileSync, mkdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
const R = new URL("../", import.meta.url).pathname, D = R + "dist/";
if (!existsSync(D)) { console.error("dist/ saknas – kör astro build först"); process.exit(1); }
const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(d + f).isDirectory() ? walk(d + f + "/") : [d + f]));
const files = walk(D), pages = files.filter((f) => f.endsWith(".html"));
const urlOf = (f: string) => "/" + f.slice(D.length).replace(/index\.html$/, "").replace(/^404\.html$/, "404.html");
// Externa länkar: rel="nofollow" som standard (ägarbeslut 2026-12-05). Undantag i data-src/follow-links.json.
const OWN = new Set(["xn--drneringhelsingborg-hwb.se", "www.xn--drneringhelsingborg-hwb.se", "dräneringhelsingborg.se"]);
const FOLLOW: string[] = JSON.parse(readFileSync(R + "data-src/follow-links.json", "utf8")).follow ?? [];
const isFollow = (u: URL) => FOLLOW.some((f) => u.href.startsWith(f) || u.hostname === f || u.hostname.endsWith("." + f));
let nofollowed = 0, extTotal = 0;
for (const p of pages) {
  const html = readFileSync(p, "utf8");
  const out = html.replace(/<a\b[^>]*>/g, (tag) => {
    const href = tag.match(/\shref="(https?:\/\/[^"]+)"/)?.[1]; if (!href) return tag;
    let u: URL; try { u = new URL(href.replace(/&amp;/g, "&")); } catch { return tag; }
    if (OWN.has(u.hostname)) return tag; extTotal++;
    if (isFollow(u)) return tag;
    const rel = tag.match(/\srel="([^"]*)"/)?.[1];
    if (rel !== undefined) { if (/\bnofollow\b/.test(rel)) return tag; nofollowed++; return tag.replace(/\srel="[^"]*"/, ` rel="${(rel + " nofollow").trim()}"`); }
    nofollowed++; return tag.replace(/^<a\b/, '<a rel="nofollow noopener"');
  });
  if (out !== html) writeFileSync(p, out);
}
const missingNofollow = pages.flatMap((p) => [...readFileSync(p, "utf8").matchAll(/<a\b[^>]*href="https?:\/\/([^/"]+)[^>]*>/g)]
  .filter((m) => !OWN.has(m[1]) && !/rel="[^"]*\bnofollow\b/.test(m[0]) && !FOLLOW.some((f) => m[0].includes(f))).map((m) => `${urlOf(p)} -> ${m[1]}`));
const known = new Set(pages.map(urlOf)), inbound = new Map<string, number>(); const broken: string[] = []; const heavy: string[] = [];
for (const p of pages) {
  const html = readFileSync(p, "utf8"); const gz = gzipSync(html).length; if (gz > 70 * 1024 && !p.includes("ordbok")) heavy.push(`${urlOf(p)} ${Math.round(gz / 1024)} kB gzip`);
  if ((html.match(/<h1[ >]/g) ?? []).length !== 1 && !p.endsWith("404.html")) broken.push(`${urlOf(p)}: ${(html.match(/<h1[ >]/g) ?? []).length} H1`);
  for (const m of html.matchAll(/href="(\/[^"#?]*)(?:[#?][^"]*)?"/g)) { const h = m[1]; inbound.set(h, (inbound.get(h) ?? 0) + 1);
    if (!known.has(h) && !existsSync(D + h.slice(1)) && !h.startsWith("/api/")) broken.push(`${urlOf(p)} -> ${h}`); }
}
const orphans = [...known].filter((u) => u !== "/" && !inbound.has(u) && u !== "/404.html" && u !== "/tack/");
mkdirSync(R + "reports", { recursive: true });
broken.push(...missingNofollow.map((x) => "saknar nofollow: " + x));
const rep = { pages: pages.length, broken, orphans, heavy, externalLinks: extTotal, nofollowAdded: nofollowed }; writeFileSync(R + "reports/links.json", JSON.stringify(rep, null, 2));
console.log(`Sidor: ${pages.length}, trasiga länkar/H1: ${broken.length}, föräldralösa: ${orphans.length}, för tunga: ${heavy.length}, externa länkar: ${extTotal} (nofollow tillagt: ${nofollowed})`);
broken.slice(0, 30).forEach((b) => console.log(" -", b));
process.exit(broken.length ? 1 : 0);

import { chromium } from "playwright-core"; import { readdirSync, statSync } from "node:fs";
const D = new URL("../../dist", import.meta.url).pathname; const pages = [];
(function walk(d, rel) { for (const f of readdirSync(d)) { const p = d + "/" + f; if (statSync(p).isDirectory()) walk(p, rel + f + "/"); else if (f === "index.html") pages.push("/" + rel); } })(D, "");
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const p = await (await b.newContext({ viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })).newPage();
const bad = []; let small = 0;
for (const path of pages) { await p.goto("http://127.0.0.1:8787" + path);
  const r = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: document.documentElement.clientWidth,
    small: [...document.querySelectorAll("a,button,input,select")].filter((e) => { const r = e.getBoundingClientRect(); return r.height > 0 && r.height < 24 && !e.closest("p,li,dd,td,figcaption,.crumbs,nav[aria-label=Brödsmulor]"); }).map((e) => e.textContent.trim().slice(0, 20)) }));
  if (r.sw > r.w) bad.push(`${path} sw=${r.sw}`); if (r.small.length) { small++; if (small < 6) console.log("små:", path, r.small.slice(0, 4).join(" | ")); } }
console.log(`Sidor: ${pages.length}, horisontell scroll: ${bad.length}`, bad.join(", "), `| sidor med små tryckytor: ${small}`);
await b.close();

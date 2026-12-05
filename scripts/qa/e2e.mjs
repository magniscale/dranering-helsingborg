// Webbläsartester mot wrangler dev (http://127.0.0.1:8787). Kör: node e2e.mjs
import { chromium } from "playwright-core";
const B = process.env.BASE_URL ?? "http://127.0.0.1:8787";
const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: "127.0.0.1,localhost" } : undefined;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome", args: ["--no-sandbox"], proxy });
const results = []; const ok = (name, pass, info = "") => { results.push({ name, pass, info }); console.log(`${pass ? "PASS" : "FAIL"}  ${name}${info ? "  – " + info : ""}`); };
const GUIDE = "/guider/backventil-aterstromning/";

// 1) Popover med mus
{ const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ignoreHTTPSErrors: true }); const p = await ctx.newPage();
  const errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  await p.goto(B + GUIDE); const t = p.locator("a.term").first(); const id = await t.getAttribute("data-term-id");
  await t.hover(); await p.waitForSelector("#term-panel:not([hidden])", { timeout: 3000 }).catch(() => {});
  const vis = await p.locator("#term-panel").isVisible(); const txt = vis ? await p.locator("#term-panel strong").innerText() : "";
  const img = vis ? await p.locator("#term-panel img").evaluate((i) => i.complete && i.naturalWidth > 0) : false;
  ok("Popover öppnas vid hovring (mus)", vis && !!txt, `term=${id} rubrik="${txt}" bild laddad=${img}`);
  ok("Popover visar SVG-illustration", img);
  await p.mouse.move(5, 5); await p.waitForTimeout(500); ok("Popover stängs när musen lämnar", !(await p.locator("#term-panel").isVisible()));
  // Tangentbord
  await t.focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(400);
  const kOpen = await p.locator("#term-panel").isVisible(); const focusIn = await p.evaluate(() => !!document.activeElement?.closest("#term-panel"));
  ok("Popover öppnas med Enter och fokus flyttas in", kOpen && focusIn);
  await p.keyboard.press("Escape"); await p.waitForTimeout(200);
  const back = await p.evaluate(() => document.activeElement?.classList.contains("term"));
  ok("Escape stänger och återställer fokus till termen", !(await p.locator("#term-panel").isVisible()) && back);
  ok("Inga JS-fel på guidesidan (desktop)", errs.length === 0, errs.join(" | ").slice(0, 300));
  await ctx.close(); }

// 2) Touch / 320 px
{ const ctx = await browser.newContext({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, ignoreHTTPSErrors: true }); const p = await ctx.newPage();
  await p.goto(B + GUIDE); const t = p.locator("a.term").first(); await t.scrollIntoViewIfNeeded(); await t.tap(); await p.waitForTimeout(500);
  const url = p.url(); const vis = await p.locator("#term-panel").isVisible();
  const box = vis ? await p.locator("#term-panel").boundingBox() : null;
  ok("Popover öppnas vid tryck (touch) utan att navigera", vis && url.endsWith(GUIDE), `panel x=${box?.x?.toFixed(0)} w=${box?.width?.toFixed(0)}`);
  ok("Popover ryms inom 320 px", !!box && box.x >= 0 && box.x + box.width <= 320, `högerkant=${box ? (box.x + box.width).toFixed(0) : "-"}`);
  await p.locator("#term-panel button").tap(); await p.waitForTimeout(200); ok("Stängknappen fungerar vid tryck", !(await p.locator("#term-panel").isVisible()));
  await p.locator("a.term").first().tap(); await p.waitForTimeout(300); await p.locator("h1").tap(); await p.waitForTimeout(200);
  ok("Tryck utanför stänger popover", !(await p.locator("#term-panel").isVisible()));
  await p.goto(B + "/"); const mb = p.locator("[data-menu-open]");
  ok("Mobil: menyknapp synlig, huvudmeny dold", await mb.isVisible() && !(await p.locator("#huvudmeny ul").isVisible()));
  await mb.tap(); await p.waitForTimeout(200);
  ok("Meny öppnas med länkar i en kolumn och fokus på första länken", await p.locator("#huvudmeny ul").isVisible() && (await mb.getAttribute("aria-expanded")) === "true" && await p.evaluate(() => document.activeElement?.textContent === "Tjänster"));
  ok("Öppen meny visar Stäng och Boka hembesök", await p.locator("[data-menu-close]").isVisible() && await p.locator("#huvudmeny .panel-cta").isVisible());
  await p.keyboard.press("Escape"); await p.waitForTimeout(150);
  ok("Escape stänger menyn och fokus går tillbaka till menyknappen", !(await p.locator("#huvudmeny ul").isVisible()) && await p.evaluate(() => document.activeElement?.hasAttribute("data-menu-open")));
  await mb.tap(); await p.locator("[data-menu-close]").tap(); await p.waitForTimeout(150); ok("Stäng × stänger menyn", !(await p.locator("#huvudmeny ul").isVisible()));
  for (const path of ["/", "/tjanster/dranering/", GUIDE, "/ordbok/", "/boka-hembesok/", "/omraden/ramlosa/", "/guider/"]) {
    await p.goto(B + path); await p.waitForLoadState("load");
    const r = await p.evaluate(() => { const w = document.documentElement.clientWidth; const sw = document.documentElement.scrollWidth;
      const wide = [...document.querySelectorAll("body *")].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.right > w + 1; }).slice(0, 3).map((e) => e.tagName + "." + e.className);
      const small = [...document.querySelectorAll("a,button,input,select,textarea")].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.height < 24 && !e.closest("p,li,dd,td") ; }).length;
      return { w, sw, wide, small }; });
    ok(`320 px utan horisontell scroll: ${path}`, r.sw <= r.w, `scrollWidth=${r.sw} ${r.wide.join(",")}${r.small ? ` (små tryckytor utanför löptext: ${r.small})` : ""}`);
    if (path === "/") await p.screenshot({ path: "reports/shot-320-start.png", fullPage: false });
    if (path === "/boka-hembesok/") await p.screenshot({ path: "reports/shot-320-boka.png", fullPage: true });
  }
  await ctx.close(); }

// 3) Ordbok-sök
{ const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }); const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(B + "/ordbok/"); const total = await p.locator("#list [data-id]").count(); ok("Ordboken serverrenderar 235 begrepp", total === 235, `${total}`);
  for (const [q, expect] of [["dranror", "drän"], ["markduk", "geotextil"], ["RF", ""], ["salpeter", "salt"], ["ROT", "rot"]]) {
    await p.fill("#gq", q); await p.waitForTimeout(250);
    const first = await p.locator("#ranked [data-id]:not([hidden]) dt").first().innerText().catch(() => ""); const n = await p.locator("#gcount").innerText();
    ok(`Sök "${q}"`, !!first && (!expect || first.toLowerCase().includes(expect)), `${n}, första: ${first.replace(/\s*utkast$/, "")}`); }
  await p.fill("#gq", "qqqzzz"); await p.waitForTimeout(250); ok("Nollresultat visar meddelande", await p.locator("#gnone").isVisible());
  await p.fill("#gq", ""); await p.waitForTimeout(250); const back = await p.locator("#list section:not([hidden])").count(); ok("Tom sökning återställer A–Ö", back > 15, `${back} bokstavssektioner`);
  await p.selectOption("#gcat", { index: 1 }); await p.waitForTimeout(250); ok("Kategorifilter", (await p.locator("#gcount").innerText()) !== "235 begrepp", await p.locator("#gcount").innerText());
  ok("Inga JS-fel i ordboken", errs.length === 0, errs.join(" | "));
  // utan JS
  const nj = await browser.newContext({ javaScriptEnabled: false }); const q = await nj.newPage(); await q.goto(B + "/ordbok/#markduk");
  ok("Ordbok fungerar utan JS (alla poster i HTML)", (await q.locator("#list [data-id]").count()) === 235);
  await q.goto(B + GUIDE); const href = await q.locator("a.term").first().getAttribute("href"); ok("Termlänk utan JS leder till ordbokens ankare", /^\/ordbok\/#/.test(href ?? ""), href);
  await nj.close(); await ctx.close(); }

// 4) Formulär i webbläsaren (Turnstile testnyckel)
{ const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, ignoreHTTPSErrors: true }); const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(B + "/boka-hembesok/?tjanst=dagvatten&ort=Påarp");
  ok("Förifyllning via URL (allowlist)", (await p.inputValue("#service")) === "dagvatten" && (await p.inputValue("#area")) === "Påarp");
  await p.goto(B + "/boka-hembesok/?tjanst=<script>&ort=<img>"); ok("Ogiltiga URL-parametrar ignoreras", (await p.inputValue("#area")) === "");
  await p.click("#next"); await p.waitForTimeout(200);
  ok("Steg 1 stoppar tomma fält med textfel och markerad ram", (await p.getAttribute("#area", "aria-invalid")) === "true" && (await p.locator("#area-err").innerText()).length > 0);
  ok("Steg 2 är dolt tills steg 1 är ifyllt", !(await p.locator("#name").isVisible()));
  await p.fill("#area", "Påarp"); await p.fill("#description", "Vatten står kvar vid husgrunden efter regn"); await p.click("#next"); await p.waitForTimeout(200);
  ok("Fortsätt till kontaktuppgifter visar steg 2 med fokus på namn", await p.locator("#name").isVisible() && await p.evaluate(() => document.activeElement?.id === "name"));
  await p.fill("#email", "anna@"); await p.click("#send"); await p.waitForTimeout(200);
  ok("Ofullständig e-post ger fältfel", (await p.getAttribute("#email", "aria-invalid")) === "true" && /fullständig/.test(await p.locator("#email-err").innerText()));
  await p.click("#back"); await p.waitForTimeout(100); ok("Tillbaka behåller ifyllda värden", (await p.inputValue("#area")) === "Påarp"); await p.click("#next");
  await p.fill("#email", ""); await p.fill("#name", "E2E Test"); await p.fill("#phone", "070 111 22 33"); await p.check("#consent");
  let token = ""; for (let i = 0; i < 30 && !token; i++) { await p.waitForTimeout(500); token = await p.evaluate(() => (document.querySelector('[name="cf-turnstile-response"]'))?.value ?? ""); }
  ok("Turnstile-widgeten laddas och ger token (testnyckel)", !!token, token ? token.slice(0, 12) + "…" : "ingen token – challenges.cloudflare.com nåddes ev. inte");
  const [resp] = await Promise.all([p.waitForResponse((r) => r.url().endsWith("/api/lead"), { timeout: 20000 }).catch(() => null), p.click("#send")]);
  await p.waitForTimeout(1200);
  ok("Formulär skickas och leder till /tack/", resp?.status() === 201 && p.url().endsWith("/tack/"), `status=${resp?.status()} url=${p.url().replace(B, "")} msg=${await p.locator("#status").innerText().catch(() => "")}`);
  ok("Inga JS-fel på bokningssidan", errs.length === 0, errs.join(" | "));
  await ctx.close(); }

await browser.close();
const f = results.filter((r) => !r.pass).length; console.log(`\n${results.length - f}/${results.length} godkända`);
import("node:fs").then((fs) => fs.writeFileSync("reports/e2e-results.json", JSON.stringify(results, null, 1)));

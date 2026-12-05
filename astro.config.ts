import { defineConfig } from "astro/config";
import { readFileSync } from "node:fs";
import { unified } from "@astrojs/markdown-remark";
import { rehypeGlossary } from "./src/lib/annotate.ts";
import { rehypeEnrich } from "./src/lib/enrich.ts";

const J = (f: string) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8"));
const glossary = J("./src/data/glossary.json");
const FORM = ["dranering","kallardranering","fuktskydd","tomtdranering","dagvatten","stenkista","oversvamningsskydd","va-arbeten","markarbeten","husgrunder"];
export default defineConfig({
  site: process.env.SITE_URL ?? "https://xn--drneringhelsingborg-hwb.se",   // dräneringhelsingborg.se (IDN/punycode)
  output: "static",
  trailingSlash: "always",
  build: { format: "directory", inlineStylesheets: "always" },
  compressHTML: true,
  devToolbar: { enabled: false },
  markdown: { processor: unified({ rehypePlugins: [rehypeGlossary(glossary), rehypeEnrich({ photos: J("./src/data/photos.json"), pagePhotos: J("./src/data/page-photos.json"), formServices: FORM })] }) },
});

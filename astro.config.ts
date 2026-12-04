import { defineConfig } from "astro/config";
import { readFileSync } from "node:fs";
import { unified } from "@astrojs/markdown-remark";
import { rehypeGlossary } from "./src/lib/annotate.ts";

const glossary = JSON.parse(readFileSync(new URL("./src/data/glossary.json", import.meta.url), "utf8"));
export default defineConfig({
  site: process.env.SITE_URL ?? "https://xn--drneringhelsingborg-hwb.se",   // dräneringhelsingborg.se (IDN/punycode)
  output: "static",
  trailingSlash: "always",
  build: { format: "directory", inlineStylesheets: "always" },
  compressHTML: true,
  devToolbar: { enabled: false },
  markdown: { processor: unified({ rehypePlugins: [rehypeGlossary(glossary)] }) },
});

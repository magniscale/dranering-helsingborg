import { getCollection } from "astro:content"; import { MODE, indexable, company } from "../lib/site"; import areas from "../data/areas.json"; import malmo from "../data/malmo-services.json";
export async function GET({ site }: { site: URL }) {
  const urls = ["/"]; if (MODE === "production") {
    urls.push("/tjanster/", "/guider/", "/ordbok/", "/pris/", "/garanti/", "/om-oss/", "/kontakt/", "/produkter/", "/vader/", "/lon-markarbetare-helsingborg/", "/lediga-jobb-helsingborg/");
    for (const s of await getCollection("services")) if (indexable(s.data.status)) urls.push(`/tjanster/${s.data.slug}/`);
    for (const g of await getCollection("guides")) if (indexable(g.data.status)) urls.push(`/guider/${g.data.slug}/`);
    for (const a of areas) if (company.verifiedCoverage.includes(a.slug)) urls.push(`/omraden/${a.slug}/`);
    if (company.verifiedCoverage.includes("malmo")) for (const s of await getCollection("services")) if (indexable(s.data.status) && (malmo as any).services[s.data.slug]) urls.push(`/malmo/${s.data.slug}/`);
  }
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${site.origin}${u}</loc></url>`).join("")}</urlset>`, { headers: { "content-type": "application/xml" } });
}

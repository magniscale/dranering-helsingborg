import { MODE } from "../lib/site";
export const GET = ({ site }: { site: URL }) => new Response(MODE === "production" ? `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /tack/\n\nSitemap: ${site.origin}/sitemap.xml\n` : "User-agent: *\nDisallow: /\n", { headers: { "content-type": "text/plain" } });

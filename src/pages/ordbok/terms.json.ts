import { glossary, imgInfo } from "../../lib/site";
export const GET = () => new Response(JSON.stringify(Object.fromEntries(glossary.map((g) => [g.id, { term: g.term, definition: g.definition, image: `/illustrations/${g.image}.svg`, alt: imgInfo(g.image)?.alt ?? "" }]))), { headers: { "content-type": "application/json" } });

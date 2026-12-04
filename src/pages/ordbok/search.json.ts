import { glossary } from "../../lib/site";
export const GET = () => new Response(JSON.stringify(glossary.map((g) => ({ id: g.id, term: g.term, definition: g.definition, aliases: g.aliases, category: g.category }))), { headers: { "content-type": "application/json" } });

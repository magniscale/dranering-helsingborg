// Build-time-markering av ordlisteterm i hast (rehype). Ingen beroende av unist-util-visit.
import { norm } from "./text.ts";
export interface Term { id: string; term: string; aliases: string[] }
type Node = { type: string; tagName?: string; value?: string; properties?: Record<string, unknown>; children?: Node[] };
const SKIP = new Set(["figure", "aside", "a", "code", "pre", "button", "h1", "h2", "h3", "h4", "h5", "h6", "script", "style", "input", "textarea", "select"]);
const isWord = (c: string | undefined) => !!c && /[\p{L}\p{N}]/u.test(c);

export function annotateTree(tree: Node, terms: Term[], opts: { skipAliases?: Set<string> } = {}): string[] {
  // längsta fras först; varje term markeras högst en gång per sida
  const phrases: { phrase: string; id: string }[] = [];
  for (const t of terms) for (const p of [t.term, ...t.aliases]) {
    if (opts.skipAliases?.has(p.toLowerCase())) continue;
    if (p.length >= 2) phrases.push({ phrase: p.toLowerCase(), id: t.id });
  }
  phrases.sort((a, b) => b.phrase.length - a.phrase.length);
  const done = new Set<string>();
  const marked: string[] = [];
  const walk = (node: Node) => {
    if (!node.children) return;
    const out: Node[] = [];
    for (const ch of node.children) {
      if (ch.type === "element") {
        if (!SKIP.has(ch.tagName!) && !(ch.properties && "dataTermId" in ch.properties)) walk(ch);
        out.push(ch);
      } else if (ch.type === "text" && ch.value) out.push(...splitText(ch.value));
      else out.push(ch);
    }
    node.children = out;
  };
  const splitText = (text: string): Node[] => {
    const lower = text.toLowerCase();
    let best: { i: number; len: number; id: string } | null = null;
    for (const { phrase, id } of phrases) {
      if (done.has(id)) continue;
      let from = 0;
      while (true) {
        const i = lower.indexOf(phrase, from);
        if (i < 0) break;
        if (!isWord(lower[i - 1]) && !isWord(lower[i + phrase.length])) { if (!best || i < best.i || (i === best.i && phrase.length > best.len)) best = { i, len: phrase.length, id }; break; }
        from = i + 1;
      }
    }
    if (!best) return [{ type: "text", value: text }];
    done.add(best.id); marked.push(best.id);
    const before = text.slice(0, best.i), hit = text.slice(best.i, best.i + best.len), after = text.slice(best.i + best.len);
    const btn: Node = { type: "element", tagName: "a", properties: { href: `/ordbok/#${best.id}`, className: ["term"], dataTermId: best.id }, children: [{ type: "text", value: hit }] };
    return [...(before ? [{ type: "text", value: before }] : []), btn, ...splitText(after)];
  };
  walk(tree);
  return marked;
}

// rehype-plugin: markerar endast termer som guidens frontmatter listar i glossaryIds.
export function rehypeGlossary(glossary: (Term & { id: string })[]) {
  const byId = new Map(glossary.map((g) => [g.id, g]));
  return () => (tree: Node, file: { data?: { astro?: { frontmatter?: { glossaryIds?: string[] } } } }) => {
    const ids = file.data?.astro?.frontmatter?.glossaryIds ?? [];
    const terms = ids.map((i) => byId.get(i)).filter(Boolean) as Term[];
    if (terms.length) annotateTree(tree, terms, { skipAliases: new Set(["va", "rf"]) });
  };
}
void norm;

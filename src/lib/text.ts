// Normalisering för sök: gemener, å/ä/ö -> a/a/o, bindestreck/skiljetecken -> mellanslag.
export function norm(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[-_/.,;:()]+/g, " ").replace(/\s+/g, " ").trim();
}
export interface Entry { id: string; term: string; definition: string; aliases: string[]; category: string }
export function rank(entries: Entry[], query: string): Entry[] {
  const q = norm(query);
  if (!q) return entries;
  const scored: [number, Entry][] = [];
  for (const e of entries) {
    const t = norm(e.term); const al = e.aliases.map(norm);
    let s = 0;
    if (t === q || al.includes(q)) s = 100;
    else if (t.startsWith(q)) s = 80;
    else if (al.some((a) => a.startsWith(q))) s = 70;
    else if (t.split(" ").some((w) => w.startsWith(q))) s = 60;
    else if (al.some((a) => a.includes(q))) s = 50;
    else if (t.includes(q)) s = 45;
    else if (norm(e.definition).includes(q)) s = 20;
    if (s) scored.push([s, e]);
  }
  return scored.sort((a, b) => b[0] - a[0] || a[1].term.localeCompare(b[1].term, "sv")).map((x) => x[1]);
}

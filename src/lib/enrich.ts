// Build-time: lägger in foton och konverteringsrutor mellan avsnitten i tjänster och guider (rehype).
// Foton: licensierade illustrativa foton ur bildpaketet, med alt-text, AVIF/WebP och kreditering.
// CTA: "Boka hembesök", "Begär kostnadsfri offert" och "Få prisförslag" – roteras per sida.
type Node = { type: string; tagName?: string; value?: string; properties?: Record<string, unknown>; children?: Node[] };
export type Variant = { w: number; h: number; fmt: string; file: string };
export type Photo = { id: string; alt: string; caption: string; width: number; height: number; color: string; variants: Variant[]; creator: string; license: string; licenseUrl: string; sourceUrl: string };

const h = (tagName: string, properties: Record<string, unknown> = {}, children: (Node | string)[] = []): Node =>
  ({ type: "element", tagName, properties, children: children.map((c) => (typeof c === "string" ? { type: "text", value: c } : c)) });

export const SIZES_CONTENT = "(min-width: 900px) 720px, 100vw";
export const srcset = (p: Photo, fmt: string, max = 1600) => p.variants.filter((v) => v.fmt === fmt && v.w <= max).map((v) => `${v.file} ${v.w}w`).join(", ");
export const fallback = (p: Photo) => p.variants.filter((v) => v.fmt === "webp").reduce((a, b) => (Math.abs(b.w - 800) < Math.abs(a.w - 800) ? b : a));
export const isPortrait = (p: Photo) => p.height > p.width;

export function photoNode(p: Photo): Node {
  const fb = fallback(p);
  return h("figure", { className: ["photo", ...(isPortrait(p) ? ["portrait"] : [])] }, [
    h("picture", {}, [
      h("source", { type: "image/avif", srcset: srcset(p, "avif"), sizes: SIZES_CONTENT }),
      h("source", { type: "image/webp", srcset: srcset(p, "webp"), sizes: SIZES_CONTENT }),
      h("img", { src: fb.file, width: fb.w, height: fb.h, alt: p.alt, loading: "lazy", decoding: "async", style: `background-color:${p.color}` }),
    ]),
    h("figcaption", {}, [
      p.caption + " ",
      h("small", {}, ["Illustrativt foto, inte ett kundprojekt. Foto: " + p.creator + ", ",
        h("a", { href: p.licenseUrl, rel: "license noopener" }, [p.license]), ", ",
        h("a", { href: p.sourceUrl, rel: "noopener" }, ["Wikimedia Commons"]), ". ",
        h("a", { href: "/bildkallor/" }, ["Bildkällor"]), "."]),
    ]),
  ]);
}

const CTA = [
  { h: "Boka ett kostnadsfritt hembesök", t: "Vi kommer ut, bedömer förutsättningarna på plats och ger dig ett fast pris. Vi svarar inom 48 timmar.", b: "Boka hembesök", l: ["Så går det till", "/guider/hur-gar-dranering-till/"] },
  { h: "Begär en kostnadsfri offert", t: "Efter hembesöket får du en skriftlig offert med fast pris – helt utan förpliktelser. Vi sköter ROT-avdraget åt dig.", b: "Begär kostnadsfri offert", l: ["Vad påverkar priset?", "/pris/"] },
  { h: "Få ett prisförslag för ditt hus", t: "Berätta kort om fastigheten så återkommer vi inom 48 timmar med nästa steg mot ett fast pris. Garanti 10–15 år.", b: "Få prisförslag", l: ["Läs om garantin", "/garanti/"] },
];
export function ctaNode(i: number, service: string): Node {
  const c = CTA[i % CTA.length];
  return h("aside", { className: ["inline-cta"], ariaLabel: c.h }, [
    h("div", {}, [h("p", { className: ["inline-cta-h"] }, [c.h]), h("p", {}, [c.t])]),
    h("div", { className: ["actions"] }, [h("a", { className: ["btn"], href: `/boka-hembesok/?tjanst=${service}` }, [c.b]), h("a", { className: ["more"], href: c.l[1] }, [c.l[0]])]),
  ]);
}

const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

type FM = { slug?: string; core?: boolean; category?: string; serviceIds?: string[]; cta?: string };
export function rehypeEnrich(opts: { photos: Photo[]; pagePhotos: Record<string, string[]>; formServices: string[] }) {
  const byId = new Map(opts.photos.map((p) => [p.id, p])); const form = new Set(opts.formServices);
  return () => (tree: Node, file: { data?: { astro?: { frontmatter?: FM } } }) => {
    const fm = file.data?.astro?.frontmatter; if (!fm?.slug) return;
    const kind = fm.category !== undefined ? "guider" : fm.core !== undefined ? "tjanster" : null; if (!kind) return;
    const path = `/${kind}/${fm.slug}/`;
    const service = kind === "tjanster" ? (form.has(fm.slug) ? fm.slug : "dranering")
      : [fm.cta, ...(fm.serviceIds ?? [])].find((s) => s && form.has(s)) ?? "dranering";
    const photos = (opts.pagePhotos[path] ?? []).map((id) => byId.get(id)).filter(Boolean) as Photo[];
    const kids = tree.children ?? [];
    const H = kids.map((n, i) => (n.type === "element" && n.tagName === "h2" ? i : -1)).filter((i) => i >= 0);
    const ins = new Map<number, Node[]>(); const add = (i: number | undefined, n: Node) => { if (i === undefined) return; ins.set(i, [...(ins.get(i) ?? []), n]); };
    // Foton före avsnitt 2 och 5, konverteringsrutor före avsnitt 4 och 7 (eller sista avsnittet på korta sidor).
    if (photos[0]) add(H[1] ?? H[0], photoNode(photos[0]));
    if (photos[1]) add(H[4] ?? (H.length > 3 ? H[H.length - 1] : undefined), photoNode(photos[1]));
    const start = hash(path) % CTA.length;
    add(H[3] ?? H[2] ?? H[H.length - 1], ctaNode(start, service));
    if (H[6] !== undefined) add(H[6], ctaNode(start + 1, service));
    if (!ins.size) return;
    const out: Node[] = [];
    kids.forEach((n, i) => { for (const x of ins.get(i) ?? []) out.push(x, { type: "text", value: "\n" }); out.push(n); });
    tree.children = out;
  };
}

import test from "node:test"; import assert from "node:assert/strict";
import { norm, rank } from "../src/lib/text.ts";
import { annotateTree } from "../src/lib/annotate.ts";
import { readFileSync } from "node:fs";
const gl = JSON.parse(readFileSync(new URL("../src/data/glossary.json", import.meta.url), "utf8"));
test("ordlistan har 235 unika id med definition", () => {
  assert.equal(gl.length, 235); assert.equal(new Set(gl.map((g: any) => g.id)).size, 235);
  assert.ok(gl.every((g: any) => g.definition && g.term && g.image && g.category));
});
test("å/ä/ö och ASCII ger samma normalisering", () => { assert.equal(norm("Dränrör"), norm("dranror")); assert.equal(norm("Källare"), "kallare"); });
for (const [q, expect] of [["RF", "rf"], ["markduk", "markduk"], ["dränrör", "dranror"], ["salpeter", "salpeter"], ["ROT", "rot"]] as const) {
  test(`sök "${q}" ger träff`, () => { const r = rank(gl, q); assert.ok(r.length > 0, q); assert.ok(r.slice(0, 5).some((e: any) => norm(e.term).includes(expect) || e.aliases.some((a: string) => norm(a).includes(expect))), `${q}: ${r.slice(0,5).map((e:any)=>e.term)}`); });
}
test("dranror (ASCII) hittar dräneringsrör", () => assert.ok(rank(gl, "dranror").length > 0));
test("nollresultat", () => assert.equal(rank(gl, "qxzvv").length, 0));
test("annotering: längsta fras, ordgräns, en gång, hoppar över länkar/rubriker", () => {
  const terms = [{ id: "va", term: "VA", aliases: [] }, { id: "dranering", term: "Dränering", aliases: ["dränera"] }];
  const tree: any = { type: "root", children: [
    { type: "element", tagName: "h2", children: [{ type: "text", value: "Dränering" }] },
    { type: "element", tagName: "p", children: [{ type: "text", value: "Vatten och VA. Dränering hjälper. Dränering igen." }] },
    { type: "element", tagName: "p", children: [{ type: "element", tagName: "a", children: [{ type: "text", value: "Dränering" }] }] }] };
  const m = annotateTree(tree, terms);
  assert.deepEqual(m.sort(), ["dranering", "va"]);
  const p = tree.children[1].children; assert.equal(p.filter((c: any) => c.tagName === "a").length, 2);
  assert.equal(tree.children[0].children[0].type, "text");
});

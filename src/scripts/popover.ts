// Global liten panel, event delegation, en SVG i taget, hämtas först vid öppning.
type T = { term: string; definition: string; image: string; alt: string };
let cache: Record<string, T> | null = null;
const panel = document.getElementById("term-panel") as HTMLElement;
let current: HTMLAnchorElement | null = null; let hideT: number | undefined;
async function data() { if (!cache) cache = await (await fetch("/ordbok/terms.json")).json(); return cache!; }
async function open(a: HTMLAnchorElement, focusPanel = false) {
  const id = a.dataset.termId!; const t = (await data())[id]; if (!t) return;
  current = a; clearTimeout(hideT);
  panel.innerHTML = `<button type="button" aria-label="Stäng">×</button><strong>${esc(t.term)}</strong><p style="margin:4px 0">${esc(t.definition)}</p><img alt="${esc(t.alt)}" width="120" height="90" src="${t.image}"><a href="/ordbok/#${id}">Läs mer i ordboken</a>`;
  panel.hidden = false; a.setAttribute("aria-expanded", "true");
  const r = a.getBoundingClientRect(); const vw = document.documentElement.clientWidth; const w = panel.offsetWidth;
  const x = scrollX + Math.max(8, Math.min(r.left, vw - w - 8)); // alltid inom viewporten, även 320 px
  panel.style.left = x + "px"; panel.style.top = r.bottom + scrollY + 6 + "px";
  if (focusPanel) (panel.querySelector("a") as HTMLElement).focus();
}
function close(restore = false) { panel.hidden = true; current?.removeAttribute("aria-expanded"); if (restore) current?.focus(); current = null; }
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const termOf = (e: Event) => (e.target as HTMLElement).closest?.("a.term[data-term-id]") as HTMLAnchorElement | null;
document.addEventListener("pointerover", (e) => { if ((e as PointerEvent).pointerType !== "mouse") return; const a = termOf(e); if (a && a !== current) open(a); });
document.addEventListener("pointerout", (e) => { if ((e as PointerEvent).pointerType !== "mouse") return; if (termOf(e) || (e.target as HTMLElement).closest?.("#term-panel")) { const to = (e as PointerEvent).relatedTarget as HTMLElement | null; if (to?.closest?.("#term-panel") || to?.closest?.("a.term")) return; hideT = window.setTimeout(() => close(), 250); } });
document.addEventListener("click", (e) => {
  const a = termOf(e);
  if (a) { if (e.detail === 0 || (e as PointerEvent).pointerType !== "mouse") { e.preventDefault(); current === a && !panel.hidden ? close() : open(a, e.detail === 0); } return; }
  if ((e.target as HTMLElement).closest("#term-panel button")) return close(true);
  if (!(e.target as HTMLElement).closest("#term-panel")) close();
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) close(true); });

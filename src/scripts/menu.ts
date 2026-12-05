// Mobilmeny (guiden s. 11): öppnas med "Meny", stängs med "Stäng ×" eller Escape; fokus tillbaka till menyknappen.
const root = document.documentElement;
const openBtn = document.querySelector<HTMLButtonElement>("[data-menu-open]");
const closeBtn = document.querySelector<HTMLButtonElement>("[data-menu-close]");
const nav = document.getElementById("huvudmeny");
if (openBtn && closeBtn && nav) {
  const set = (open: boolean) => {
    root.classList.toggle("menu-open", open); openBtn.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
    if (open) nav.querySelector<HTMLAnchorElement>("ul a")?.focus(); else openBtn.focus();
  };
  openBtn.addEventListener("click", () => set(true));
  closeBtn.addEventListener("click", () => set(false));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && root.classList.contains("menu-open")) set(false); });
  // Håll tabbfokus i panelen när den är öppen.
  nav.addEventListener("keydown", (e) => {
    if (e.key !== "Tab" || !root.classList.contains("menu-open")) return;
    const f = [...nav.querySelectorAll<HTMLElement>("a,button")].filter((el) => el.offsetParent !== null);
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  matchMedia("(min-width:1024px)").addEventListener("change", (m) => { if (m.matches && root.classList.contains("menu-open")) set(false); });
}

export {};

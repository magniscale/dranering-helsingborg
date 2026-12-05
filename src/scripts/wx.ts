// Gemensamma väderikoner och hämtning (Workern frågar SMHI och cachar 15 min).
export const ICONS: Record<string, string> = {
  sun: '<circle cx="24" cy="24" r="9" fill="#F5B301"/><g stroke="#F5B301" stroke-width="3" stroke-linecap="round"><path d="M24 4v6M24 38v6M4 24h6M38 24h6M9.9 9.9l4.2 4.2M33.9 33.9l4.2 4.2M9.9 38.1l4.2-4.2M33.9 14.1l4.2-4.2"/></g>',
  partly: '<circle cx="18" cy="17" r="8" fill="#F5B301"/><path d="M16 38h20a8 8 0 0 0 0-16 11 11 0 0 0-21 3 6.5 6.5 0 0 0 1 13z" fill="#C9D6DE"/>',
  cloud: '<path d="M13 36h23a9 9 0 0 0 0-18 12 12 0 0 0-23 3 7.5 7.5 0 0 0 0 15z" fill="#9FB3C2"/>',
  fog: '<path d="M13 26h23a9 9 0 0 0 0-18 12 12 0 0 0-23 3 7.5 7.5 0 0 0 0 15z" fill="#C9D6DE"/><g stroke="#9FB3C2" stroke-width="3" stroke-linecap="round"><path d="M8 33h32M12 40h26"/></g>',
  rain: '<path d="M13 28h23a9 9 0 0 0 0-18 12 12 0 0 0-23 3 7.5 7.5 0 0 0 0 15z" fill="#9FB3C2"/><g stroke="#006BB1" stroke-width="3" stroke-linecap="round"><path d="M16 33l-3 7M25 33l-3 7M34 33l-3 7"/></g>',
  sleet: '<path d="M13 28h23a9 9 0 0 0 0-18 12 12 0 0 0-23 3 7.5 7.5 0 0 0 0 15z" fill="#9FB3C2"/><path d="M17 33l-3 7M33 33l-3 7" stroke="#006BB1" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="37" r="2.5" fill="#6B7F8E"/>',
  snow: '<path d="M13 28h23a9 9 0 0 0 0-18 12 12 0 0 0-23 3 7.5 7.5 0 0 0 0 15z" fill="#9FB3C2"/><g fill="#6B7F8E"><circle cx="15" cy="37" r="2.5"/><circle cx="24" cy="40" r="2.5"/><circle cx="33" cy="37" r="2.5"/></g>',
  thunder: '<path d="M13 28h23a9 9 0 0 0 0-18 12 12 0 0 0-23 3 7.5 7.5 0 0 0 0 15z" fill="#6B7F8E"/><path d="M25 28l-6 9h5l-3 8 9-11h-5l3-6z" fill="#F5B301"/>',
};
export type Hour = { time: string; temp: number; precipMm: number; kind: string; text: string };
export type Wx = { time: string; temp: number; humidity: number; precipMm: number; precip24h: number; text: string; rain: boolean; kind: string; hours: Hour[] };
const cache = new Map<string, Promise<Wx>>();
export function getWeather(slug: string): Promise<Wx> {
  if (!cache.has(slug)) cache.set(slug, fetch(`/api/weather/${slug}/`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Wx>; }));
  return cache.get(slug)!;
}
export const icon = (kind: string, size: number, title: string) => `<svg viewBox="0 0 48 48" width="${size}" height="${size}" role="img" aria-label="${title}"><title>${title}</title>${ICONS[kind] ?? ICONS.cloud}</svg>`;
export const fmt = (n: number) => n.toLocaleString("sv-SE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const hhmm = (iso: string) => new Date(iso).toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Stockholm" });

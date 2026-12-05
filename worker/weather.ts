// Aktuellt väder per ortsida från SMHI:s öppna prognos-API (snow1g, CC BY 4.0). Svaret cachas i 15 minuter.
import orter from "../data-src/geo/orter.json" with { type: "json" };

type Step = { time: string; intervalParametersStartTime?: string; data: Record<string, number> };
export type Hour = { time: string; temp: number; precipMm: number; kind: string; text: string };
export type Weather = { time: string; temp: number; humidity: number; precipMm: number; precip24h: number; symbol: number; text: string; rain: boolean; kind: string; hours: Hour[] };

const TEXT = ["", "Klart", "Nästan klart", "Växlande molnighet", "Halvklart", "Molnigt", "Mulet", "Dimma", "Lätta regnskurar", "Regnskurar", "Kraftiga regnskurar", "Åskskurar", "Lätta byar av snöblandat regn", "Byar av snöblandat regn", "Kraftiga byar av snöblandat regn", "Lätta snöbyar", "Snöbyar", "Kraftiga snöbyar", "Lätt regn", "Regn", "Kraftigt regn", "Åska", "Lätt snöblandat regn", "Snöblandat regn", "Kraftigt snöblandat regn", "Lätt snöfall", "Snöfall", "Ymnigt snöfall"];
const kindOf = (s: number) => s <= 2 ? "sun" : s <= 4 ? "partly" : s <= 6 ? "cloud" : s === 7 ? "fog" : s === 11 || s === 21 ? "thunder" : (s >= 8 && s <= 10) || (s >= 18 && s <= 20) ? "rain" : (s >= 12 && s <= 14) || (s >= 22 && s <= 24) ? "sleet" : "snow";
const r1 = (n: number) => Math.round(n * 10) / 10;

export function parseSmhi(json: { timeSeries: Step[] }, now = Date.now()): Weather | null {
  const ts = json.timeSeries ?? []; const i = ts.findIndex((t) => Date.parse(t.time) >= now - 30 * 60_000);
  if (i < 0) return null; const d = ts[i].data; const end = Date.parse(ts[i].time) + 24 * 3600_000;
  const p = (t: Step) => Math.max(0, t.data.precipitation_amount_mean ?? 0);
  const precip24h = ts.slice(i).filter((t) => Date.parse(t.time) <= end).reduce((s, t) => s + p(t), 0);
  const symbol = Math.round(d.symbol_code ?? 0); const kind = kindOf(symbol); const precipMm = r1(p(ts[i]));
  const hours = ts.slice(i + 1, i + 13).map((t) => { const s2 = Math.round(t.data.symbol_code ?? 0); return { time: t.time, temp: r1(t.data.air_temperature), precipMm: r1(p(t)), kind: kindOf(s2), text: TEXT[s2] ?? "" }; });
  return { time: ts[i].time, temp: r1(d.air_temperature), humidity: Math.round(d.relative_humidity), precipMm, precip24h: r1(precip24h), symbol, text: TEXT[symbol] ?? "", rain: precipMm > 0 || ["rain", "sleet", "thunder"].includes(kind), kind, hours };
}

const COORD = new Map((orter as { orter: { slug?: string; main?: boolean; lat: number; lng: number }[] }).orter.map((o) => [o.slug ?? (o.main ? "helsingborg" : ""), o]));

export async function handleWeather(req: Request, ctx?: ExecutionContext): Promise<Response> {
  const slug = new URL(req.url).pathname.split("/")[3] ?? ""; const o = COORD.get(slug);
  const h = { "content-type": "application/json; charset=utf-8" };
  if (!o) return new Response(JSON.stringify({ error: "unknown_place" }), { status: 404, headers: { ...h, "cache-control": "no-store" } });
  const cache = (globalThis as unknown as { caches?: { default: Cache } }).caches?.default; const key = new Request(`https://weather.cache/v2/${slug}`);
  const hit = await cache?.match(key); if (hit) return hit;
  try {
    const r = await fetch(`https://opendata-download-metfcst.smhi.se/api/category/snow1g/version/1/geotype/point/lon/${o.lng.toFixed(4)}/lat/${o.lat.toFixed(4)}/data.json?timeseries=30`, { headers: { "user-agent": "draneringhelsingborg.se" } });
    if (!r.ok) throw new Error(`SMHI ${r.status}`);
    const w = parseSmhi(await r.json()); if (!w) throw new Error("tom prognos");
    const res = new Response(JSON.stringify(w), { headers: { ...h, "cache-control": "public, max-age=900" } });
    if (cache) { const p = cache.put(key, res.clone()); ctx?.waitUntil(p); }
    return res;
  } catch (e) {
    console.log("Väder:", (e as Error).message);
    return new Response(JSON.stringify({ error: "unavailable" }), { status: 502, headers: { ...h, "cache-control": "no-store" } });
  }
}

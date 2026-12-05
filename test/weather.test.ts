import { test } from "node:test"; import assert from "node:assert/strict";
import { parseSmhi } from "../worker/weather.ts";
const now = Date.parse("2026-12-05T11:40:00Z");
const step = (time: string, d: Record<string, number>) => ({ time, data: { air_temperature: 2.84, relative_humidity: 91, precipitation_amount_mean: 0, symbol_code: 6, ...d } });
test("väljer aktuell timme och summerar nederbörd 24 h", () => {
  const w = parseSmhi({ timeSeries: [step("2026-12-05T10:00:00Z", { precipitation_amount_mean: 9 }), step("2026-12-05T12:00:00Z", { precipitation_amount_mean: 1.24, symbol_code: 19 }), step("2026-12-05T18:00:00Z", { precipitation_amount_mean: 2 }), step("2026-12-07T12:00:00Z", { precipitation_amount_mean: 5 })] }, now)!;
  assert.equal(w.time, "2026-12-05T12:00:00Z"); assert.equal(w.temp, 2.8); assert.equal(w.humidity, 91);
  assert.equal(w.precipMm, 1.2); assert.equal(w.precip24h, 3.2); assert.equal(w.rain, true); assert.equal(w.kind, "rain"); assert.equal(w.text, "Regn");
  assert.equal(w.hours.length, 2); assert.equal(w.hours[0].precipMm, 2);
});
test("uppehåll ger ingen regnflagga", () => {
  const w = parseSmhi({ timeSeries: [step("2026-12-05T12:00:00Z", { symbol_code: 1 })] }, now)!;
  assert.equal(w.rain, false); assert.equal(w.kind, "sun"); assert.equal(w.precipMm, 0);
});
test("tom prognos ger null", () => assert.equal(parseSmhi({ timeSeries: [] }, now), null));

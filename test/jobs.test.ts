import { test } from "node:test"; import assert from "node:assert/strict";
import { trimJobs, jobsUrl } from "../src/lib/jobs.ts";
test("trimJobs plockar ut fälten och kortar beskrivningen", () => {
  const r = trimJobs({ total: { value: 7 }, hits: [{ id: "1", headline: "Anläggare", webpage_url: "https://arbetsformedlingen.se/platsbanken/annonser/1", publication_date: "2026-12-09T12:00:00", application_deadline: null, employer: { name: "Bolag AB" }, workplace_address: { municipality: "Helsingborg" }, occupation: { label: "Väg- och anläggningsarbetare" }, employment_type: { label: "Tillsvidare" }, working_hours_type: { label: "Heltid" }, description: { text: "ord ".repeat(100) } }, { id: "2" }] });
  assert.equal(r.total, 7); assert.equal(r.jobs.length, 1); assert.equal(r.jobs[0].place, "Helsingborg"); assert.ok(r.jobs[0].excerpt.length <= 222); assert.ok(r.jobs[0].excerpt.endsWith("…"));
});
test("jobsUrl bygger rätt filter", () => {
  assert.match(jobsUrl("helsingborg", "bygg"), /municipality=qj3q_oXH_MGR&occupation-field=j7Cq_ZJe_GkT/);
  assert.doesNotMatch(jobsUrl("skane", "alla"), /occupation-field/); assert.match(jobsUrl("skane", "alla"), /region=CaRE_1nn_cSU/);
});

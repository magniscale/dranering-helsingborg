// Lediga jobb från Arbetsförmedlingens öppna JobSearch-API (JobTech). Svaret cachas i 30 minuter.
export const LOC = { helsingborg: "municipality=qj3q_oXH_MGR", skane: "region=CaRE_1nn_cSU" } as const;
export const FIELD_BYGG = "j7Cq_ZJe_GkT"; // yrkesområde Bygg och anläggning
export type Job = { id: string; title: string; employer: string; place: string; occupation: string; type: string; hours: string; published: string; deadline: string | null; url: string; excerpt: string };
type Hit = { id: string; headline?: string; webpage_url?: string; application_deadline?: string | null; publication_date?: string; employer?: { name?: string }; workplace_address?: { municipality?: string | null; region?: string | null }; occupation?: { label?: string }; employment_type?: { label?: string }; working_hours_type?: { label?: string }; description?: { text?: string } };

export function trimJobs(json: { total?: { value?: number }; hits?: Hit[] }): { total: number; jobs: Job[] } {
  const jobs = (json.hits ?? []).map((h) => {
    const text = (h.description?.text ?? "").replace(/\s+/g, " ").trim();
    return {
      id: String(h.id), title: h.headline ?? "", employer: h.employer?.name ?? "", place: h.workplace_address?.municipality ?? h.workplace_address?.region ?? "",
      occupation: h.occupation?.label ?? "", type: h.employment_type?.label ?? "", hours: h.working_hours_type?.label ?? "",
      published: h.publication_date ?? "", deadline: h.application_deadline ?? null,
      url: h.webpage_url ?? `https://arbetsformedlingen.se/platsbanken/annonser/${h.id}`,
      excerpt: text.length > 220 ? text.slice(0, 217).replace(/\s+\S*$/, "") + " …" : text,
    };
  }).filter((j) => j.title);
  return { total: json.total?.value ?? jobs.length, jobs };
}

export function jobsUrl(scope: keyof typeof LOC, field: "bygg" | "alla", limit = 50) {
  return `https://jobsearch.api.jobtechdev.se/search?${LOC[scope]}${field === "bygg" ? `&occupation-field=${FIELD_BYGG}` : ""}&sort=pubdate-desc&limit=${limit}`;
}

export async function handleJobs(req: Request, ctx?: ExecutionContext): Promise<Response> {
  const u = new URL(req.url); const scope = u.searchParams.get("scope") === "skane" ? "skane" : "helsingborg"; const field = u.searchParams.get("field") === "alla" ? "alla" : "bygg";
  const h = { "content-type": "application/json; charset=utf-8" };
  const cache = (globalThis as unknown as { caches?: { default: Cache } }).caches?.default; const key = new Request(`https://jobs.cache/v1/${scope}/${field}`);
  const hit = await cache?.match(key); if (hit) return hit;
  try {
    const r = await fetch(jobsUrl(scope, field), { headers: { accept: "application/json", "user-agent": "draneringhelsingborg.se" } });
    if (!r.ok) throw new Error(`JobSearch ${r.status}: ${(await r.text()).slice(0, 120)}`);
    const res = new Response(JSON.stringify({ scope, field, fetched: new Date().toISOString(), ...trimJobs(await r.json()) }), { headers: { ...h, "cache-control": "public, max-age=1800" } });
    if (cache) { const p = cache.put(key, res.clone()); ctx?.waitUntil(p); }
    return res;
  } catch (e) {
    console.log("Jobb:", (e as Error).message);
    return new Response(JSON.stringify({ error: "unavailable", detail: (e as Error).message.slice(0, 160) }), { status: 502, headers: { ...h, "cache-control": "no-store" } });
  }
}

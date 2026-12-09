// Lediga jobb från Arbetsförmedlingens öppna JobSearch-API (JobTech). Hämtas vid bygget och direkt i webbläsaren
// (API:t tillåter CORS). Workern kan inte hämta härifrån: JobTechs server ger TLS-fel (525) mot Cloudflare.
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

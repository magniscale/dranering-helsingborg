import { handleLead, type Env } from "./lead.ts";
import { handleWeather } from "./weather.ts";
import { handleJobs } from "./jobs.ts";
import { purgeOldLeads, retryNotifications, RETENTION_MONTHS } from "./retention.ts";

// Obs: exportera bara handlers härifrån (workerd tillåter inga andra namngivna exporter).
export default {
  async fetch(request: Request, env: Env, ctx?: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (url.hostname.startsWith("www.")) { url.hostname = url.hostname.slice(4); return Response.redirect(url.toString(), 301); } // en kanonisk värd
    if (url.pathname === "/api/lead") return handleLead(request, env);
    if (url.pathname.startsWith("/api/weather/") && request.method === "GET") return handleWeather(request, ctx);
    if ((url.pathname === "/api/jobs" || url.pathname === "/api/jobs/") && request.method === "GET") return handleJobs(request, ctx);
    if (url.pathname.startsWith("/api/"))
      return new Response(JSON.stringify({ error: "not_found" }), { status: 404, headers: { "content-type": "application/json", "cache-control": "no-store" } });
    return env.ASSETS.fetch(request);
  },
  async scheduled(_c: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    if (!env.DB) return;
    ctx.waitUntil(purgeOldLeads(env.DB).then((n) => console.log(`Gallring: ${n} förfrågningar äldre än ${RETENTION_MONTHS} månader raderade`)));
    if (env.EMAIL && env.NOTIFY_TO && env.NOTIFY_FROM) ctx.waitUntil(retryNotifications(env.DB, env.EMAIL, env.NOTIFY_TO, env.NOTIFY_FROM).then((n) => n && console.log(`Avisering: ${n} förfrågningar skickade i efterhand`)));
  },
};

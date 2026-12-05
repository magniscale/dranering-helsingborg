import companyJson from "../data/company.json";
import sources from "../data/sources.json";
import glossary from "../data/glossary.json";
type Company = Omit<typeof companyJson, "verifiedCoverage"> & { verifiedCoverage: string[] };
const company = companyJson as unknown as Company;
export { company, sources, glossary };
export const MODE: "preview" | "production" = (import.meta.env.SITE_MODE ?? "preview") === "production" ? "production" : "preview";
export const isLive = (status: string) => (MODE === "production" ? status === "approved" : true);
export const indexable = (status: string) => MODE === "production" && status === "approved";
export const SERVICE_OPTIONS: Record<string, string> = {};
export const srcMap = new Map((sources as { id: string; name: string; url: string }[]).map((s) => [s.id, s]));
export const imgInfo = (id: string) => (JSON.parse(JSON.stringify(imageManifest)).illustrations as { id: string; alt: string; title: string; file: string }[]).find((i) => i.id === id);
import imageManifest from "../data/image-manifest.json";
export const fmtKr = (n: number) => n.toLocaleString("sv-SE") + " kr";
// Principbild för inledande vy (guiden s. 9): husgrund för grund/källare, markyta för tomt och avledning.
const GROUND = new Set(["grundsektion", "fukt", "skivor", "platta", "process", "case-1", "case-2", "case-3"]);
export const heroFor = (imageId?: string | null) => (imageId && !GROUND.has(imageId) ? "markyta" : "husgrund");

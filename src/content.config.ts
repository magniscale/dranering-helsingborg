import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";
const status = z.enum(["draft", "review", "approved"]);
const faq = z.array(z.object({ q: z.string(), a: z.string() }));
export const collections = {
  guides: defineCollection({ loader: glob({ pattern: "*.md", base: "./src/content/guides" }), schema: z.object({
    title: z.string(), slug: z.string().regex(/^[a-z0-9-]+$/), category: z.enum(["Problem", "Process", "Produkt", "Pris och ROT", "DIY", "Lokalt"]),
    intent: z.string(), seoTitle: z.string().max(60), description: z.string().min(100).max(170), shortAnswer: z.string(), outline: z.array(z.string()),
    serviceIds: z.array(z.string()).min(1), glossaryIds: z.array(z.string()), sources: z.array(z.string()), image: z.string(), cta: z.string(),
    faq, checklist: z.array(z.string()).default([]), relatedGuides: z.array(z.string()), author: z.string(), reviewer: z.string().nullable(),
    draftedAt: z.string(), publishedAt: z.string().nullable(), status }) }),
  services: defineCollection({ loader: glob({ pattern: "*.md", base: "./src/content/services" }), schema: z.object({
    title: z.string(), slug: z.string().regex(/^[a-z0-9-]+$/), seoTitle: z.string().max(60), description: z.string().min(100).max(170),
    intro: z.string(), symptoms: z.string(), steps: z.array(z.string()), faq, relatedServices: z.array(z.string()), sources: z.array(z.string()),
    image: z.string(), core: z.boolean(), reviewer: z.string().nullable(), reviewedAt: z.string().nullable(), status }) }),
};

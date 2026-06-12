import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
import { listPublishedCityPages } from "@/lib/city/data";

export const revalidate = 86400;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env.baseUrl();
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/check`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/template`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/negotiate-rent`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/guarantee-terms`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/terms`, changeFrequency: "yearly", priority: 0.1 },
    { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.1 },
  ];

  let cityPages: MetadataRoute.Sitemap = [];
  try {
    const cities = await listPublishedCityPages();
    cityPages = cities.map((c) => ({
      url: `${base}/negotiate-rent/${c.slug}`,
      lastModified: c.updated_at,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }));
  } catch {
    // sitemap must not fail the build when the DB is unreachable
  }

  return [...staticPages, ...cityPages];
}

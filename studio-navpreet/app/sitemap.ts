import type { MetadataRoute } from "next";
import { getDb } from "@/lib/store";

export const dynamic = "force-dynamic";

const BASE = "https://studionavpreet.in";

export default function sitemap(): MetadataRoute.Sitemap {
  const db = getDb();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${BASE}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE}/projects`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${BASE}/experience`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/journal`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${BASE}/contact`, lastModified: now, changeFrequency: "yearly", priority: 0.7 },
    { url: `${BASE}/book`, lastModified: now, changeFrequency: "yearly", priority: 0.9 },
  ];

  const projects: MetadataRoute.Sitemap = db.projects
    .filter((p) => p.published)
    .map((p) => ({
      url: `${BASE}/projects/${p.slug}`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    }));

  const posts: MetadataRoute.Sitemap = db.posts
    .filter((p) => p.published)
    .map((p) => ({
      url: `${BASE}/journal/${p.slug}`,
      lastModified: new Date(p.createdAt),
      changeFrequency: "yearly",
      priority: 0.6,
    }));

  const pages: MetadataRoute.Sitemap = db.pages
    .filter((p) => p.published)
    .map((p) => ({
      url: `${BASE}/p/${p.slug}`,
      lastModified: new Date(p.createdAt),
      changeFrequency: "monthly",
      priority: 0.5,
    }));

  return [...staticRoutes, ...projects, ...posts, ...pages];
}

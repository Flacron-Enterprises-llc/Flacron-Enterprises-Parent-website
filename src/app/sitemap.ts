import { MetadataRoute } from "next";
import { getCompleteApps } from "@/lib/apps-data";
import { getPublishedPosts } from "@/lib/blog-data";
import { SITE_URL } from "@/lib/site";
import { redirectedPaths } from "@/lib/redirect-rules";

const BASE = SITE_URL;

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: BASE, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE}/ecosystem`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${BASE}/solutions`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/industries`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/partners`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/about`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/contact`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/book-demo`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/ai-engine`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/blog`, changeFrequency: "daily", priority: 0.8 },
    { url: `${BASE}/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/terms`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/refund-policy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/disclaimer`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/cookies`, changeFrequency: "yearly", priority: 0.3 },
  ];

  // No try/catch here: if Central is down with no last good catalog, getCompleteApps() throws and the sitemap
  // answers 500, so search engines keep the previous sitemap instead of one missing live products.
  const apps = await getCompleteApps();
  // Only pages that answer 200: a withdrawn product still present in a fallback source (Firebase CMS) redirects.
  const appRoutes: MetadataRoute.Sitemap = apps
    .filter((app) => !redirectedPaths.has(`/apps/${app.slug}`))
    .map((app) => ({
      url: `${BASE}/apps/${app.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.9,
    }));

  let postRoutes: MetadataRoute.Sitemap = [];
  try {
    const posts = await getPublishedPosts();
    postRoutes = posts.map((post) => ({
      url: `${BASE}/blog/${post.slug}`,
      lastModified: post.updatedAt ?? post.publishedAt,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    }));
  } catch (error) {
    console.error("sitemap: failed to load blog posts", error);
  }

  return [...staticRoutes, ...appRoutes, ...postRoutes];
}

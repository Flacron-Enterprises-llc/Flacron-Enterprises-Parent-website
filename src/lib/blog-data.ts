import { isFirebaseConfigured } from "./firebase-server";
import { BLOG_COLLECTION, isBlogCategory, isLive, type BlogPost } from "./blog";
import { GROWTH_ENGINE } from "./growth-engine";

/**
 * Server-only. Blog posts are written in the Flacron Growth Engine (Social Studio → Blog (Flacron Enterprises)) and read
 * here through its public content API with this site's publishable key. Posts made earlier in this site's own
 * admin (Firestore) are still served, so existing URLs and RSS guids keep working; a Growth Engine post with the
 * same slug wins.
 */

/** Shown only when Firestore is unreachable or has no posts yet, so /blog and /rss.xml are never empty. */
const FALLBACK_POSTS: BlogPost[] = [
  {
    slug: "welcome-to-the-flacron-enterprises-blog",
    title: "Welcome to the Flacron Enterprises Blog",
    excerpt:
      "Company news, product launches, feature updates and practical guides from the team building the Flacron AI ecosystem — all in one place.",
    content: `This is the new home for everything happening at **Flacron Enterprises**.

## What you will find here

- **Company news and announcements** — milestones, partnerships and events.
- **Product launches** — new apps joining the Flacron ecosystem.
- **Feature updates** — what changed in the products you already use, and why.
- **Guides and insights** — practical articles on using AI in construction, insurance, sales, cybersecurity, sports and personal growth.

## Follow along

Every post here is also published to our [RSS feed](/rss.xml) and shared on our LinkedIn company page. Prefer email? Sign up for the newsletter at the bottom of any page.

Want to see the products in action? [Book a demo](/book-demo) with our team.`,
    category: "announcement",
    tags: ["Flacron Enterprises", "Announcement"],
    author: "Flacron Enterprises",
    status: "published",
    publishedAt: "2026-11-26T09:00:00.000Z",
  },
];

function normalize(raw: Partial<BlogPost> & { slug: string }): BlogPost {
  return {
    slug: raw.slug,
    title: raw.title ?? raw.slug,
    excerpt: raw.excerpt ?? "",
    content: raw.content ?? "",
    category: isBlogCategory(raw.category) ? raw.category : "blog",
    tags: Array.isArray(raw.tags) ? raw.tags.filter((t) => typeof t === "string" && t.trim()) : [],
    author: raw.author || "Flacron Enterprises",
    coverImage: raw.coverImage || undefined,
    status: raw.status === "published" ? "published" : "draft",
    publishedAt: raw.publishedAt ?? new Date(0).toISOString(),
    updatedAt: raw.updatedAt,
    guid: typeof raw.guid === "string" && raw.guid ? raw.guid : undefined,
    excludeFromFeed: !!raw.excludeFromFeed,
  };
}

const byNewest = (a: BlogPost, b: BlogPost) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt);

interface GrowthEnginePost {
  slug: string;
  guid: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  tags: string[];
  author: string;
  coverImageUrl: string | null;
  publishedAt: string;
  updatedAt: string;
  excludeFromFeed: boolean;
}

/** Live posts from the Growth Engine (it only ever returns published, date-reached posts). null = unreachable. */
export async function getGrowthEnginePosts(): Promise<BlogPost[] | null> {
  try {
    const res = await fetch(`${GROWTH_ENGINE.endpoint}/api/v1/content/blog/posts`, {
      headers: { "X-App-Key": GROWTH_ENGINE.key },
      // Matches the API's own max-age: a post published in the Growth Engine shows here within a minute.
      next: { revalidate: 60 },
      // The homepage and every product page wait on this list: a slow Growth Engine must not hold them up.
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      console.error("blog: Growth Engine answered", res.status);
      return null;
    }
    const { items } = (await res.json()) as { items: GrowthEnginePost[] };
    return items.map((p) =>
      normalize({
        ...p,
        category: p.category as BlogPost["category"],
        coverImage: p.coverImageUrl ?? undefined,
        status: "published",
      }),
    );
  } catch (error) {
    console.error("blog: Growth Engine unreachable", error);
    return null;
  }
}

/** Every post in Firestore (drafts included), newest first. null when Firestore is unavailable. */
export async function getAllPostsRaw(): Promise<BlogPost[] | null> {
  if (!isFirebaseConfigured()) return null;
  try {
    const { getDb } = await import("./firebase-server");
    // The collection is small; filtering in memory avoids needing a composite Firestore index.
    const snapshot = await getDb().collection(BLOG_COLLECTION).get();
    return snapshot.docs.map((doc) => normalize({ ...(doc.data() as Partial<BlogPost>), slug: doc.id })).sort(byNewest);
  } catch (error) {
    console.error("blog: failed to load posts", error);
    return null;
  }
}

const LEGACY_TTL_MS = 60_000;
let legacyCache: { at: number; posts: BlogPost[] } | null = null;
let legacyLoad: Promise<BlogPost[] | null> | null = null;

/**
 * Firestore posts for public pages, kept in memory. The collection is finished (new posts are written in the Growth
 * Engine), so once loaded, a page never waits for Firestore again: an old copy is served while a new one loads.
 */
async function getLegacyPosts(): Promise<BlogPost[] | null> {
  if (legacyCache && Date.now() - legacyCache.at < LEGACY_TTL_MS) return legacyCache.posts;
  legacyLoad ??= getAllPostsRaw()
    .then((posts) => {
      if (posts) legacyCache = { at: Date.now(), posts };
      return posts;
    })
    .finally(() => { legacyLoad = null; });
  return legacyCache ? legacyCache.posts : legacyLoad;
}

/** Published posts whose date has arrived, newest first: Growth Engine posts plus earlier Firestore posts. */
export async function getPublishedPosts(): Promise<BlogPost[]> {
  const [growth, legacy] = await Promise.all([getGrowthEnginePosts(), getLegacyPosts()]);
  const bySlug = new Map<string, BlogPost>();
  for (const p of (legacy ?? []).filter((x) => isLive(x))) bySlug.set(p.slug, p);
  for (const p of growth ?? []) bySlug.set(p.slug, p);
  const live = [...bySlug.values()].sort(byNewest);
  return live.length ? live : FALLBACK_POSTS;
}

export async function getPublishedPost(slug: string): Promise<BlogPost | undefined> {
  return (await getPublishedPosts()).find((p) => p.slug === slug);
}

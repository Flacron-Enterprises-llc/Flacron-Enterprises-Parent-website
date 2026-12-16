import type { AppDefinition } from "@/data/apps";
import type { BlogPost } from "./blog";

/**
 * Cross-links between blog posts and product pages, from existing data only: a product is "in" a post when its exact
 * name appears in the post's title, tags or content, case-insensitive and as a whole word ("FlacronCV" does not match
 * "Flacron", and "Flacron Lead" does not match "flacronlead.com"). Link targets and bare URLs in the Markdown are
 * ignored, so a domain or an href never counts as a mention.
 */

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function nameMatcher(name: string): RegExp | null {
  const words = name.trim().split(/\s+/).filter(Boolean).map(escapeRegExp);
  if (!words.length) return null;
  return new RegExp(`(?<![\\p{L}\\p{N}_])${words.join("\\s+")}(?![\\p{L}\\p{N}_])`, "iu");
}

function postText(post: BlogPost): string {
  const content = post.content
    .replace(/\]\([^)]*\)/g, "]") // Markdown link targets: [text](url) -> [text]
    .replace(/<[^>]+>/g, " ") // inline HTML tags and their attributes
    .replace(/\bhttps?:\/\/\S+/gi, " "); // bare URLs
  return [post.title, ...post.tags, content].join("\n");
}

/** Catalog products named in this post, in catalog order. */
export function productsInPost(post: BlogPost, apps: AppDefinition[]): AppDefinition[] {
  const text = postText(post);
  return apps.filter((app) => nameMatcher(app.name)?.test(text));
}

/** Up to `limit` posts that name this product, newest first (posts are already sorted newest first). */
export function postsMentioningProduct(app: AppDefinition, posts: BlogPost[], limit = 3): BlogPost[] {
  const re = nameMatcher(app.name);
  if (!re) return [];
  return posts.filter((post) => re.test(postText(post))).slice(0, limit);
}

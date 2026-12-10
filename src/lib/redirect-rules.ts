/**
 * URL rules shared by next.config.ts (redirects), src/middleware.ts (410 Gone) and src/app/sitemap.ts (which must
 * never list a URL that redirects). No imports: next.config.ts loads this file before the app is built.
 */

// Old WordPress-style URLs that Search Console reports as 404, plus products withdrawn from the catalog.
// Each one also gets a trailing-slash variant in next.config.ts, so "/home/" reaches "/" in a single 308.
export const legacyRedirects: Array<[string, string]> = [
  ["/home", "/"],
  ["/about-us", "/about"],
  ["/contact-us", "/contact"],
  ["/terms-conditions", "/terms"],
  ["/privacy-policy-2", "/privacy"],
  ["/cookie-policy", "/cookies"],
  ["/blogs", "/blog"],
  ["/flacronbuild", "/apps/flacronbuild"],
  ["/flacronconnect-ai", "/ecosystem"],
  ["/rapidclaimpro", "/ecosystem"],
  ["/flacronsport", "/apps/flacronsport"],
  ["/flacronsport-daily", "/apps/flacronsport"],
  ["/tchitaka-growth", "/apps/beingtchitaka"],
  ["/cryptopilot-ai", "/apps/cryptopilotai"],
  ["/flacroncv", "/apps/flacroncv"],
  ["/apps", "/ecosystem"],
  // Products withdrawn from the catalog until they have a live site; their old pages are indexed.
  ["/apps/flacrongamezone", "/ecosystem"],
  ["/apps/flacronconnect-ai", "/ecosystem"],
  ["/apps/flacronsecure-ai", "/ecosystem"],
  ["/apps/flacronpay", "/ecosystem"],
  ["/apps/rapidclaimpro", "/ecosystem"],
];

/** Paths that redirect elsewhere, so they never belong in the sitemap. */
export const redirectedPaths = new Set(legacyRedirects.map(([from]) => from));

/**
 * Old WordPress-only paths with no replacement on this site: they answer 410 Gone (see src/middleware.ts, whose
 * `config.matcher` must list the same paths). Regex source of the first path segment(s), without the leading "/".
 * None of these match a real route: there is no /feed, /author, /wp-*, /category, /tag or /YYYY/MM route.
 */
export const GONE_PATH_PATTERN =
  "(?:feed|comments/feed|xmlrpc\\.php|author|wp-admin|wp-content|wp-includes|wp-json|category|tag|\\d{4}/\\d{2})(?:/|$)";

const goneRe = new RegExp(`^/${GONE_PATH_PATTERN}`, "i");

export function isGonePath(pathname: string): boolean {
  return goneRe.test(pathname);
}

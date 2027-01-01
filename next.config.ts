import type { NextConfig } from "next";
import { legacyRedirects, GONE_PATH_PATTERN } from "./src/lib/redirect-rules";

/**
 * Public pages rendered per request (Next's own ISR cache does not refresh reliably on Amplify). They are the same for
 * every visitor, so CloudFront keeps each one: fresh for a minute, then served at once while it fetches a new copy.
 * Never list a page that reads cookies or shows account data here.
 */
const CDN_CACHED_PAGES = ["/", "/about", "/blog", "/book-demo", "/ecosystem", "/industries", "/solutions"];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Next's built-in "strip the trailing slash" redirect runs before every custom redirect, which turned
  // "/home/" into two hops ("/home/" -> "/home" -> "/"). It is switched off here and re-added as the last rule
  // below, after the legacy rules (which each match with and without the slash) have had their turn.
  skipTrailingSlashRedirect: true,
  async headers() {
    const cache = (source: string, value: string) => ({ source, headers: [{ key: "Cache-Control", value: `public, max-age=0, ${value}` }] });
    return [
      ...CDN_CACHED_PAGES.map((source) => cache(source, "s-maxage=60, stale-while-revalidate=86400")),
      // A product page can answer 404 or 500 (not published yet, Central down), and this header covers those answers
      // too, so it gets no stale copies: an error must be gone within a minute.
      cache("/apps/:slug", "s-maxage=60"),
    ];
  },
  async redirects() {
    return [
      ...legacyRedirects.flatMap(([from, to]) => [
        { source: from, destination: to, permanent: true },
        { source: `${from}/`, destination: to, permanent: true },
      ]),
      // Document verification links in the "/verify/CODE" form land on the verify page with the code filled in.
      { source: "/verify/:code([A-Za-z0-9]{6,32})", destination: "/verify?code=:code", permanent: false },
      // Same as Next's built-in rule ("/about/" -> "/about"), except for old WordPress paths: those go on to
      // src/middleware.ts with the slash, so "/feed/" answers 410 directly instead of 308 then 410.
      {
        source: `/:path((?!${GONE_PATH_PATTERN})(?!\\.well-known(?:/.*)?).+)/`,
        destination: "/:path",
        permanent: true,
      },
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    unoptimized: false,
  },
  compiler: {
    // Strip console.log in production, but keep warnings and errors: server logs need them (e.g. Central fallbacks).
    removeConsole: process.env.NODE_ENV === "production" ? { exclude: ["error", "warn"] } : false,
  },
};

export default nextConfig;

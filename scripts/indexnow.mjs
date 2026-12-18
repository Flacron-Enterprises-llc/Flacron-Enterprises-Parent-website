#!/usr/bin/env node
/**
 * Tell IndexNow (Bing, and through it Copilot and ChatGPT search; also Yandex, Seznam, Naver) which URLs changed.
 *
 *   npm run indexnow                      every <loc> in the live sitemap
 *   npm run indexnow -- <url> [<url> ...] only these URLs
 *
 * The key file public/<KEY>.txt must already be live on the site, so run this after a deploy. See docs/indexnow.md.
 */

const HOST = "www.flacronenterprises.com";
const SITE = `https://${HOST}`;
const KEY = "fdd9ed0d774f69ef48b4739b98da9457";
const KEY_LOCATION = `${SITE}/${KEY}.txt`;
const SITEMAP_URL = `${SITE}/sitemap.xml`;
const ENDPOINT = "https://api.indexnow.org/indexnow";

async function sitemapUrls() {
  const res = await fetch(SITEMAP_URL, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`${SITEMAP_URL} answered ${res.status}`);
  const xml = await res.text();
  const decode = (s) =>
    s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'");
  return [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => decode(m[1]));
}

async function main() {
  const args = process.argv.slice(2);
  const urls = [...new Set(args.length ? args : await sitemapUrls())];

  const foreign = urls.filter((u) => {
    try {
      return new URL(u).host !== HOST;
    } catch {
      return true;
    }
  });
  if (foreign.length) throw new Error(`Not URLs on ${HOST}: ${foreign.join(", ")}`);
  if (!urls.length) throw new Error("No URLs to submit.");

  console.log(`Submitting ${urls.length} URL(s) to ${ENDPOINT}`);
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList: urls }),
    signal: AbortSignal.timeout(30_000),
  });
  const body = await res.text();
  console.log(`HTTP ${res.status} ${res.statusText}${body ? `\n${body}` : ""}`);
  // 200 = accepted, 202 = accepted, key validation pending. Anything else is a failure.
  if (res.status !== 200 && res.status !== 202) process.exitCode = 1;
}

main().catch((err) => {
  console.error(`indexnow: ${err.message}`);
  process.exitCode = 1;
});

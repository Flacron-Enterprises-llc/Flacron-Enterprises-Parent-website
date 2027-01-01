import type { Metadata } from "next";
import type { AppDefinition } from "@/data/apps";
import { absoluteUrl, OG_IMAGE, SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

/**
 * Remote (Flacron Central) text can already carry the brand suffix and/or a trailing period. Strip both so the
 * root layout's title.template can add the brand exactly once.
 */
export function normalizeTitle(raw: string): string {
  const brandSuffix = /\s*[|\-–—]\s*Flacron Enterprises\.?\s*$/i;
  let t = raw.trim();
  for (let prev = ""; prev !== t; ) {
    prev = t;
    t = t.replace(brandSuffix, "").replace(/[.\s]+$/, "");
  }
  return t;
}

const MAX_TITLE_LENGTH = 60;
const MAX_DESCRIPTION_LENGTH = 160;

/** Longest run of whole words within max, without a dangling connector or punctuation at the end. */
function clipWords(text: string, max: number): string {
  if (text.length <= max) return text;
  const words = text.slice(0, max + 1).split(/\s+/).slice(0, -1).join(" ");
  return (words || text.slice(0, max)).replace(/(?:\s+(?:&|and|or|for|of|to|in|on|with|the|a|an|your|its)|[\s,;:|–—-])+$/i, "");
}

/**
 * Search engines cut titles at about 60 characters. Product and post titles are written in other systems, so an
 * over-long one is shortened here: first drop a trailing "for <audience>" phrase, else keep the words that fit.
 */
export function fitTitle(title: string): string {
  if (title.length <= MAX_TITLE_LENGTH) return title;
  const withoutAudience = title.replace(/\s+for\s+[^,&]+$/i, "");
  return withoutAudience.length <= MAX_TITLE_LENGTH ? withoutAudience : clipWords(title, MAX_TITLE_LENGTH);
}

/** Title for a page: the root template adds the brand only when the whole title still fits. */
export function pageTitleMetadata(title: string): Metadata["title"] {
  return `${title} | ${SITE_NAME}`.length <= MAX_TITLE_LENGTH ? title : { absolute: fitTitle(title) };
}

/** Meta description within about 160 characters, ending at a sentence or clause when one is close enough. */
export function fitDescription(raw: string): string {
  const text = raw.trim();
  if (text.length <= MAX_DESCRIPTION_LENGTH) return text;
  const head = text.slice(0, MAX_DESCRIPTION_LENGTH);
  const sentence = Math.max(...[". ", "! ", "? "].map((m) => head.lastIndexOf(m)));
  if (sentence >= 80) return head.slice(0, sentence + 1);
  // A dash sets off a whole aside, so cut there before cutting inside a comma-separated list.
  const dash = Math.max(head.lastIndexOf(" — "), head.lastIndexOf(" – "));
  const clause = dash >= 80 ? dash : Math.max(head.lastIndexOf(", "), head.lastIndexOf("; "));
  return `${clause >= 80 ? head.slice(0, clause) : clipWords(text, MAX_DESCRIPTION_LENGTH - 1)}.`;
}

/** Meta description for an app page: seo.description, else tagline, else the sitewide default. */
export function getAppDescription(app: AppDefinition): string {
  return app.seo?.description?.trim() || app.tagline?.trim() || SITE_DESCRIPTION;
}

export function generateAppMetadata(app: AppDefinition): Metadata {
  const customTitle = app.seo?.title ? normalizeTitle(app.seo.title) : "";
  let pageTitle: string;
  let socialTitle: string;
  let title: Metadata["title"];
  if (customTitle) {
    // Explicit SEO title is used verbatim: no brand suffix from the root template.
    pageTitle = customTitle;
    socialTitle = customTitle;
    title = { absolute: fitTitle(customTitle) };
  } else {
    const full = normalizeTitle(`${app.name} — ${app.tagline}`);
    pageTitle = `${full} | ${SITE_NAME}`.length <= MAX_TITLE_LENGTH ? full : normalizeTitle(app.name);
    socialTitle = `${pageTitle} | ${SITE_NAME}`; // og/twitter titles bypass the root title.template
    title = pageTitle;
  }
  const description = fitDescription(getAppDescription(app));
  const canonicalPath = `/apps/${app.slug}`;
  return {
    title,
    description,
    keywords: app.seo?.keywords,
    alternates: { canonical: canonicalPath },
    openGraph: {
      title: socialTitle,
      description,
      siteName: SITE_NAME,
      type: "website",
      url: absoluteUrl(canonicalPath),
      images: [
        {
          url: OG_IMAGE,
          width: 1200,
          height: 630,
          alt: socialTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: [OG_IMAGE],
    },
  };
}

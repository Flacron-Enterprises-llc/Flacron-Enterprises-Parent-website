import { apps as staticApps, getAppBySlug as staticGetBySlug } from "@/data/apps";
import type { AppDefinition } from "@/data/apps";
import { isFirebaseConfigured } from "./firebase-server";
import { getCentralCatalog, getCentralCatalogItem } from "./central";

/**
 * Where the app grid and app pages get their content, in order: Flacron Central's product registry (the CRM —
 * add a product there, write its page under Products → Product pages, publish it, and it shows up here within
 * a minute); then this site's own Firebase CMS, for anything not yet managed in Central; then the static
 * fallback list, so the site is never blank even with both unreachable.
 */
async function getFirebaseApps(): Promise<AppDefinition[] | null> {
  if (!isFirebaseConfigured()) return null;
  try {
    const { getDb } = await import("./firebase-server");
    const db = getDb();
    const snapshot = await db.collection("apps").orderBy("name").get();
    if (snapshot.empty) return null;
    return snapshot.docs.map((doc) => doc.data() as AppDefinition);
  } catch {
    return null;
  }
}

/**
 * Thrown when a product (or the whole catalog) cannot be resolved because Central is down and no fallback has it.
 * Pages let it surface as a server error (5xx) so search engines retry later, instead of a 404 that drops the URL.
 */
export class CatalogUnavailableError extends Error {
  constructor(what: string) {
    super(`Product catalog unavailable: ${what} (Flacron Central failed and no fallback has it)`);
    this.name = "CatalogUnavailableError";
  }
}

async function getFallbackApps(reason: string): Promise<AppDefinition[]> {
  const firebase = await getFirebaseApps();
  console.warn(`[apps-data] ${reason}; using the ${firebase ? "Firebase CMS" : "static"} product list`);
  return firebase ?? staticApps;
}

/** The product list for grids and menus. Never throws: Central (or its last good copy), then Firebase, then static. */
export async function getApps(): Promise<AppDefinition[]> {
  const central = await getCentralCatalog<AppDefinition>();
  if (central.status === "ok") return central.data;
  if (central.status === "unconfigured") return (await getFirebaseApps()) ?? staticApps;
  return getFallbackApps("Flacron Central catalog unavailable");
}

/**
 * The complete product list, for the sitemap. Same sources as getApps(), but when Central is configured and failed
 * with no last good copy, it throws CatalogUnavailableError rather than return a partial fallback list that would
 * silently drop live products.
 */
export async function getCompleteApps(): Promise<AppDefinition[]> {
  const central = await getCentralCatalog<AppDefinition>();
  if (central.status === "ok") return central.data;
  if (central.status === "unconfigured") return (await getFirebaseApps()) ?? staticApps;
  throw new CatalogUnavailableError("full catalog");
}

/**
 * One product. undefined only when it really does not exist (Central answered and no fallback has it, or Central is
 * not configured and no fallback has it). Throws CatalogUnavailableError when Central failed and no fallback has it.
 */
export async function getAppBySlug(slug: string): Promise<AppDefinition | undefined> {
  const central = await getCentralCatalogItem<AppDefinition>(slug);
  if (central.status === "ok") return central.data;

  const firebase = await getFirebaseApps();
  const fallback = firebase?.find((a) => a.slug === slug) ?? staticGetBySlug(slug);
  if (central.status === "failed") {
    if (!fallback) throw new CatalogUnavailableError(`product "${slug}"`);
    console.warn(`[apps-data] Flacron Central unavailable; serving "${slug}" from the ${firebase?.some((a) => a.slug === slug) ? "Firebase CMS" : "static"} list`);
  }
  return fallback;
}

export async function getAllSlugs(): Promise<string[]> {
  return (await getApps()).map((a) => a.slug);
}

/**
 * Server-only client for Flacron Central's public website API: the product catalog (source of truth for the
 * app grid and app pages) and lead intake (contact / book-demo forms). Both are unauthenticated, rate-limited
 * endpoints meant for exactly this site — see Flacron Central's `docs/AWS_DEPLOYMENT.md` and
 * `src/modules/website/public.controller.ts`. Never imported from a "use client" component: it runs server-side
 * only (Server Components, Route Handlers), so there is no browser exposure and no CORS to configure.
 */

function baseUrl(): string | null {
  const url = process.env.CENTRAL_API_URL;
  return url ? url.replace(/\/+$/, "") : null;
}

export function isCentralConfigured(): boolean {
  return !!baseUrl();
}

/** Every request to Central gives up after this long, so a slow Central never hangs a page. */
const CENTRAL_TIMEOUT_MS = 5000;

/**
 * Outcome of a Central read. "not-found" means Central answered and the item does not exist; "failed" means
 * Central was unreachable, timed out or errored (the item may well exist); "unconfigured" means no CENTRAL_API_URL.
 */
export type CentralResult<T> =
  | { status: "ok"; data: T; stale?: boolean }
  | { status: "not-found" }
  | { status: "failed" }
  | { status: "unconfigured" };

/** After a failure, Central is skipped for this long, so one page does not wait out a timeout per request. */
const CENTRAL_RETRY_AFTER_MS = 30_000;

interface CentralState {
  downUntil: number;
  catalog: unknown[] | null;
  items: Map<string, unknown>;
}

/**
 * Per-process state, on globalThis so every route bundle shares one copy: when Central last failed, and the last
 * catalog and items it served successfully (so an outage after the first good answer still serves every product).
 */
const state = ((globalThis as { __centralState?: CentralState }).__centralState ??= {
  downUntil: 0,
  catalog: null,
  items: new Map(),
});

function markDown(path: string, reason: string): CentralResult<never> {
  state.downUntil = Date.now() + CENTRAL_RETRY_AFTER_MS;
  console.warn(`[central] GET ${path} ${reason}; using a fallback, and skipping Central for ${CENTRAL_RETRY_AFTER_MS / 1000} s`);
  return { status: "failed" };
}

async function get<T>(path: string): Promise<CentralResult<T>> {
  const base = baseUrl();
  if (!base) return { status: "unconfigured" };
  if (Date.now() < state.downUntil) return { status: "failed" };
  try {
    const res = await fetch(`${base}${path}`, {
      // The catalog changes rarely; a short cache keeps every page load from calling out, while still picking
      // up a newly published product within a minute (matches Central's own `Cache-Control: max-age=60`).
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(CENTRAL_TIMEOUT_MS),
    });
    if (res.status === 404) return { status: "not-found" };
    if (!res.ok) return markDown(path, `answered HTTP ${res.status}`);
    const data = (await res.json()) as T | null;
    return data == null ? { status: "not-found" } : { status: "ok", data };
  } catch (error) {
    const reason = error instanceof Error && error.name === "TimeoutError" ? `timed out after ${CENTRAL_TIMEOUT_MS} ms` : String(error);
    return markDown(path, `failed (${reason})`);
  }
}

/** The published product catalog, already shaped exactly like `AppDefinition`. Falls back to the last good copy. */
export async function getCentralCatalog<T>(): Promise<CentralResult<T[]>> {
  const result = await get<T[]>("/v1/public/catalog");
  if (result.status === "ok" && Array.isArray(result.data) && result.data.length) {
    state.catalog = result.data;
    return result;
  }
  if (result.status === "unconfigured") return result;
  if (result.status === "ok") console.warn("[central] catalog came back empty; treating it as unavailable");
  if (state.catalog) {
    console.warn("[central] serving the last good catalog from memory");
    return { status: "ok", data: state.catalog as T[], stale: true };
  }
  return { status: "failed" };
}

/** One product. "not-found" only when Central itself says so; on failure, the last good copy if there is one. */
export async function getCentralCatalogItem<T extends { slug: string }>(slug: string): Promise<CentralResult<T>> {
  const key = slug.toLowerCase();
  const result = await get<T>(`/v1/public/catalog/${encodeURIComponent(key)}`);
  if (result.status === "ok") {
    state.items.set(key, result.data);
    return result;
  }
  if (result.status !== "failed") return result;
  const cached = (state.items.get(key) as T | undefined) ?? (state.catalog as T[] | null)?.find((a) => a.slug.toLowerCase() === key);
  if (cached) {
    console.warn(`[central] serving the last good copy of "${key}" from memory`);
    return { status: "ok", data: cached, stale: true };
  }
  return result;
}

export type CentralFormType = "contact" | "book-demo" | "api-access" | "white-label" | "custom-order";

export interface CentralFormInput {
  name: string;
  email: string;
  company?: string;
  phone?: string;
  subject?: string;
  product?: string;
  team_size?: string;
  message?: string;
  project_type?: string;
  budget?: string;
  marketing_opt_in?: boolean;
  page?: string;
  referrer?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
}

/**
 * Submits a form straight into Flacron Central: it becomes a Contact + Lead in the CRM. Returns whether Central
 * accepted it; callers should still keep their own record of the submission (e.g. send the confirmation email)
 * even when this fails, so a visitor's message is never silently lost because Central was briefly unreachable.
 */
export async function submitToCentral(form: CentralFormType, input: CentralFormInput): Promise<boolean> {
  const base = baseUrl();
  if (!base) return false;
  try {
    const res = await fetch(`${base}/v1/public/forms/${form}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      cache: "no-store",
      signal: AbortSignal.timeout(CENTRAL_TIMEOUT_MS),
    });
    return res.status === 202;
  } catch {
    return false;
  }
}

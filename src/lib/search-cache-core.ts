import { createHash } from "node:crypto";

/**
 * Short shared cache lifetime (60 seconds) so repeated searches avoid
 * duplicate database work while staying fresh alongside immediate invalidation.
 */
export const SEARCH_CACHE_TTL_SECONDS = 60;

export interface SearchCacheKeyInput {
  query: string;
  filters?: Record<string, unknown>;
  sort?: string;
  page?: number;
  limit: number;
}

export interface SearchCacheEntry<T> {
  cacheKey: string;
  normalizedQuery: string;
  resultLimit: number;
  payload: T;
  expiresAt: string;
}

export interface SearchCacheStore<T> {
  get(cacheKey: string, nowIso: string): Promise<SearchCacheEntry<T> | null>;
  set(entry: SearchCacheEntry<T>, nowIso: string): Promise<void>;
  invalidateAll(): Promise<void>;
}

export function normalizeSearchQuery(query: string): string {
  return query.trim().slice(0, 200).replace(/\s+/g, " ").toLocaleLowerCase("en-US");
}

function stableSortValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(stableSortValue);
  }
  if (value && typeof value === "object") {
    const sortedEntries = Object.entries(value as Record<string, unknown>)
      .filter(([, entryValue]) => entryValue !== undefined)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => [k, stableSortValue(v)]);
    return Object.fromEntries(sortedEntries);
  }
  return value;
}

export function buildSearchCacheKey(input: SearchCacheKeyInput): {
  normalizedQuery: string;
  cacheKey: string;
} {
  const normalizedQuery = normalizeSearchQuery(input.query);
  const canonicalPayload = stableSortValue({
    q: normalizedQuery,
    filters: input.filters ?? {},
    sort: input.sort ?? "newest",
    page: input.page ?? 1,
    limit: input.limit,
  });

  const digest = createHash("sha256")
    .update(JSON.stringify(canonicalPayload))
    .digest("hex");

  return {
    normalizedQuery,
    cacheKey: `search:v1:${digest}`,
  };
}

export async function getCachedSearchOrCompute<T>(
  store: SearchCacheStore<T>,
  input: SearchCacheKeyInput,
  compute: () => Promise<T>,
  options?: { ttlSeconds?: number; now?: Date },
): Promise<{ data: T; cacheHit: boolean; cacheKey: string }> {
  const now = options?.now ?? new Date();
  const nowIso = now.toISOString();
  const ttlSeconds = options?.ttlSeconds ?? SEARCH_CACHE_TTL_SECONDS;
  const { normalizedQuery, cacheKey } = buildSearchCacheKey(input);

  const cached = await store.get(cacheKey, nowIso);
  if (cached && cached.expiresAt > nowIso) {
    return { data: cached.payload, cacheHit: true, cacheKey };
  }

  const freshData = await compute();
  const expiresAt = new Date(now.getTime() + ttlSeconds * 1000).toISOString();

  await store.set(
    {
      cacheKey,
      normalizedQuery,
      resultLimit: input.limit,
      payload: freshData,
      expiresAt,
    },
    nowIso,
  );

  return { data: freshData, cacheHit: false, cacheKey };
}

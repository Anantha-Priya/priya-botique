import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import {
  getCachedSearchOrCompute,
  type SearchCacheEntry,
  type SearchCacheKeyInput,
  type SearchCacheStore,
} from "./search-cache-core";

function isMissingSearchCacheTable(code?: string): boolean {
  return code === "PGRST205" || code === "42P01";
}

function createSupabaseSearchCacheStore<T>(): SearchCacheStore<T> | null {
  try {
    const admin = createAdminClient();

    return {
      async get(cacheKey, nowIso) {
        const { data, error } = await admin
          .from("search_cache")
          .select("cache_key,normalized_query,result_limit,payload,expires_at")
          .eq("cache_key", cacheKey)
          .gt("expires_at", nowIso)
          .maybeSingle();

        if (error) {
          if (isMissingSearchCacheTable(error.code)) return null;
          console.warn("Search cache read failed:", error.message);
          return null;
        }
        if (!data) return null;

        return {
          cacheKey: data.cache_key,
          normalizedQuery: data.normalized_query,
          resultLimit: data.result_limit,
          payload: data.payload as T,
          expiresAt: data.expires_at,
        };
      },

      async set(entry: SearchCacheEntry<T>, nowIso) {
        // Bounded cleanup of up to 50 expired rows before writing.
        await admin
          .from("search_cache")
          .delete()
          .lte("expires_at", nowIso)
          .limit(50);

        const { error } = await admin.from("search_cache").upsert(
          {
            cache_key: entry.cacheKey,
            normalized_query: entry.normalizedQuery,
            result_limit: entry.resultLimit,
            payload: entry.payload,
            expires_at: entry.expiresAt,
          },
          { onConflict: "cache_key" },
        );

        if (error && !isMissingSearchCacheTable(error.code)) {
          console.warn("Search cache write failed:", error.message);
        }
      },

      async invalidateAll() {
        const { error } = await admin
          .from("search_cache")
          .delete()
          .neq("cache_key", "");

        if (error && !isMissingSearchCacheTable(error.code)) {
          console.warn("Search cache invalidation failed:", error.message);
        }
      },
    };
  } catch {
    return null;
  }
}

export async function runWithSharedSearchCache<T>(
  input: SearchCacheKeyInput,
  compute: () => Promise<T>,
): Promise<T> {
  const store = createSupabaseSearchCacheStore<T>();
  if (!store) {
    return compute();
  }

  const result = await getCachedSearchOrCompute(store, input, compute);
  return result.data;
}

export async function invalidateSharedSearchCache(): Promise<void> {
  const store = createSupabaseSearchCacheStore<unknown>();
  if (!store) return;
  await store.invalidateAll();
}

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  buildSearchCacheKey,
  getCachedSearchOrCompute,
  normalizeSearchQuery,
} from "./search-cache-core.ts";

function createInMemorySearchCacheStore() {
  const entries = new Map();

  return {
    size() {
      return entries.size;
    },
    async get(cacheKey, nowIso) {
      const entry = entries.get(cacheKey);
      if (!entry || entry.expiresAt <= nowIso) {
        return null;
      }
      return entry;
    },
    async set(entry) {
      entries.set(entry.cacheKey, entry);
    },
    async invalidateAll() {
      entries.clear();
    },
  };
}

test("normalizeSearchQuery trims, collapses whitespace, and preserves special characters", () => {
  assert.equal(normalizeSearchQuery("   Silk   Saree  "), "silk saree");
  assert.equal(normalizeSearchQuery("A,B[]().:*%_\\'\""), "a,b[]().:*%_\\'\"");
});

test("buildSearchCacheKey separates autocomplete (12) and full search (48), filters, sort, and page", () => {
  const autocomplete = buildSearchCacheKey({ query: "Kurti", limit: 12 });
  const fullSearch = buildSearchCacheKey({ query: "  kurti  ", limit: 48 });
  const filtered = buildSearchCacheKey({
    query: "kurti",
    filters: { color: "Burgundy" },
    limit: 48,
  });
  const sorted = buildSearchCacheKey({
    query: "kurti",
    sort: "price-asc",
    limit: 48,
  });
  const page2 = buildSearchCacheKey({
    query: "kurti",
    page: 2,
    limit: 48,
  });

  assert.equal(autocomplete.normalizedQuery, fullSearch.normalizedQuery);
  assert.notEqual(autocomplete.cacheKey, fullSearch.cacheKey);
  assert.notEqual(fullSearch.cacheKey, filtered.cacheKey);
  assert.notEqual(fullSearch.cacheKey, sorted.cacheKey);
  assert.notEqual(fullSearch.cacheKey, page2.cacheKey);
});

test("shared search cache returns cached results before TTL and recomputes after expiration or invalidation", async () => {
  const store = createInMemorySearchCacheStore();
  let dbCalls = 0;

  const compute = async () => {
    dbCalls += 1;
    return [{ id: `prod-${dbCalls}` }];
  };

  const t0 = new Date("2026-12-22T06:00:00.000Z");
  const first = await getCachedSearchOrCompute(
    store,
    { query: "Saree", limit: 12 },
    compute,
    { ttlSeconds: 60, now: t0 },
  );
  assert.equal(first.cacheHit, false);
  assert.equal(dbCalls, 1);

  const t30 = new Date("2026-12-22T06:00:30.000Z");
  const second = await getCachedSearchOrCompute(
    store,
    { query: "  saree ", limit: 12 },
    compute,
    { ttlSeconds: 60, now: t30 },
  );
  assert.equal(second.cacheHit, true);
  assert.equal(dbCalls, 1);

  // Simulate product/category invalidation
  await store.invalidateAll();
  const afterInvalidation = await getCachedSearchOrCompute(
    store,
    { query: "saree", limit: 12 },
    compute,
    { ttlSeconds: 60, now: t30 },
  );
  assert.equal(afterInvalidation.cacheHit, false);
  assert.equal(dbCalls, 2);

  // After TTL expires (t30 + 61s)
  const tExpired = new Date("2026-12-22T06:01:31.000Z");
  const expired = await getCachedSearchOrCompute(
    store,
    { query: "saree", limit: 12 },
    compute,
    { ttlSeconds: 60, now: tExpired },
  );
  assert.equal(expired.cacheHit, false);
  assert.equal(dbCalls, 3);
});

test("migration and cache invalidation hooks cover both product and category changes", () => {
  const migration = readFileSync(
    new URL(
      "../../supabase/migrations/20261222000000_search_rate_limit_and_cache.sql",
      import.meta.url,
    ),
    "utf8",
  );
  const catalogueCache = readFileSync(
    new URL("./catalogue-cache.ts", import.meta.url),
    "utf8",
  );

  assert.match(migration, /products_invalidate_search_cache/);
  assert.match(migration, /product_images_invalidate_search_cache/);
  assert.match(migration, /product_variants_invalidate_search_cache/);
  assert.match(migration, /categories_invalidate_search_cache/);
  assert.match(catalogueCache, /revalidatePublicCatalogue/);
  assert.match(catalogueCache, /revalidatePublicCategories/);
  assert.match(catalogueCache, /invalidateSharedSearchCache/);
});

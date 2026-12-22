import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  buildRateLimitHeaders,
  consumeRateLimitWithRpc,
  DEFAULT_SEARCH_RATE_LIMIT,
  getSearchRateLimitConfig,
  hashClientIp,
  resolveClientIpFromHeaders,
} from "./search-rate-limit-core.ts";

function createInMemoryRateLimitRpc() {
  const buckets = new Map();
  let nowSeconds = 1_700_000_000;

  return {
    advanceTime(seconds) {
      nowSeconds += seconds;
    },
    async rpc({ p_ip_hash, p_limit, p_window_seconds }) {
      const bucketStart = Math.floor(nowSeconds / p_window_seconds) * p_window_seconds;
      const expiresAt = bucketStart + p_window_seconds;
      const key = `${p_ip_hash}:${bucketStart}`;
      const nextCount = (buckets.get(key) ?? 0) + 1;
      buckets.set(key, nextCount);

      const allowed = nextCount <= p_limit;
      return {
        data: [
          {
            allowed,
            request_count: nextCount,
            remaining: Math.max(0, p_limit - nextCount),
            retry_after_seconds: allowed ? 0 : Math.max(1, expiresAt - nowSeconds),
            reset_at: new Date(expiresAt * 1000).toISOString(),
          },
        ],
        error: null,
      };
    },
  };
}

test("rate limit config defaults to 120 requests per 60s and honors env overrides", () => {
  assert.deepEqual(getSearchRateLimitConfig({}), {
    limit: DEFAULT_SEARCH_RATE_LIMIT,
    windowSeconds: 60,
  });
  assert.deepEqual(
    getSearchRateLimitConfig({
      SEARCH_RATE_LIMIT_MAX: "45",
      SEARCH_RATE_LIMIT_WINDOW_SECONDS: "30",
    }),
    { limit: 45, windowSeconds: 30 },
  );
});

test("deployment-aware client IP resolver ignores spoofed x-forwarded-for outside Vercel", () => {
  const makeHeaders = (entries) => ({
    get(name) {
      return entries[name.toLowerCase()] ?? null;
    },
  });

  // Local dev ignores arbitrary x-forwarded-for
  assert.equal(
    resolveClientIpFromHeaders(
      makeHeaders({ "x-forwarded-for": "198.51.100.42" }),
      { NODE_ENV: "development" },
    ),
    "127.0.0.1",
  );

  // On Vercel, trusts x-vercel-forwarded-for first
  assert.equal(
    resolveClientIpFromHeaders(
      makeHeaders({
        "x-vercel-forwarded-for": "203.0.113.10, 10.0.0.1",
        "x-forwarded-for": "198.51.100.99",
      }),
      { VERCEL: "1" },
    ),
    "203.0.113.10",
  );
});

test("hashClientIp pseudonymizes IP addresses via HMAC without storing raw IP", () => {
  const secret = "test-hmac-secret-at-least-32-bytes-long";
  const digestA = hashClientIp("203.0.113.10", secret);
  const digestB = hashClientIp("203.0.113.11", secret);

  assert.equal(digestA.length, 64);
  assert.notEqual(digestA, digestB);
  assert.equal(digestA.includes("203.0.113.10"), false);
});

test("requests within limit succeed and requests exceeding limit return Retry-After for 429", async () => {
  const mock = createInMemoryRateLimitRpc();
  const config = { limit: 3, windowSeconds: 60 };
  const ipHash = hashClientIp("203.0.113.10", "test-hmac-secret-at-least-32-bytes");

  for (let i = 1; i <= 3; i++) {
    const res = await consumeRateLimitWithRpc(mock.rpc, { ipHash, config });
    assert.equal(res.allowed, true);
    assert.equal(res.remaining, 3 - i);
  }

  const blocked = await consumeRateLimitWithRpc(mock.rpc, { ipHash, config });
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
  assert.ok(blocked.retryAfterSeconds >= 1);

  const headers = buildRateLimitHeaders(blocked);
  assert.equal(headers["Retry-After"], String(blocked.retryAfterSeconds));
  assert.equal(headers["X-RateLimit-Remaining"], "0");
});

test("concurrent requests cannot bypass the rate limit and different IPs have separate buckets", async () => {
  const mock = createInMemoryRateLimitRpc();
  const config = { limit: 5, windowSeconds: 60 };
  const ipA = hashClientIp("203.0.113.10", "test-hmac-secret-at-least-32-bytes");
  const ipB = hashClientIp("203.0.113.20", "test-hmac-secret-at-least-32-bytes");

  const concurrent = await Promise.all(
    Array.from({ length: 8 }, () =>
      consumeRateLimitWithRpc(mock.rpc, { ipHash: ipA, config }),
    ),
  );
  const allowedCount = concurrent.filter((r) => r.allowed).length;
  const blockedCount = concurrent.filter((r) => !r.allowed).length;
  assert.equal(allowedCount, 5);
  assert.equal(blockedCount, 3);

  const otherIpResult = await consumeRateLimitWithRpc(mock.rpc, {
    ipHash: ipB,
    config,
  });
  assert.equal(otherIpResult.allowed, true);
  assert.equal(otherIpResult.remaining, 4);
});

test("rate limit counter resets after the window expires", async () => {
  const mock = createInMemoryRateLimitRpc();
  const config = { limit: 2, windowSeconds: 60 };
  const ipHash = hashClientIp("203.0.113.10", "test-hmac-secret-at-least-32-bytes");

  await consumeRateLimitWithRpc(mock.rpc, { ipHash, config });
  await consumeRateLimitWithRpc(mock.rpc, { ipHash, config });
  const blocked = await consumeRateLimitWithRpc(mock.rpc, { ipHash, config });
  assert.equal(blocked.allowed, false);

  mock.advanceTime(61);
  const afterReset = await consumeRateLimitWithRpc(mock.rpc, { ipHash, config });
  assert.equal(afterReset.allowed, true);
  assert.equal(afterReset.remaining, 1);
});

test("search API, full search page, and UI components enforce rate limiting and handle 429", () => {
  const apiRoute = readFileSync(
    new URL("../app/api/catalogue/search/route.ts", import.meta.url),
    "utf8",
  );
  const searchPage = readFileSync(
    new URL("../app/(store)/search/page.tsx", import.meta.url),
    "utf8",
  );
  const searchShell = readFileSync(
    new URL("../components/catalogue/search-shell.tsx", import.meta.url),
    "utf8",
  );
  const searchModal = readFileSync(
    new URL("../components/catalogue/catalogue-search.tsx", import.meta.url),
    "utf8",
  );

  assert.match(apiRoute, /consumeSearchRateLimit/);
  assert.match(apiRoute, /status:\s*429/);
  assert.match(searchPage, /consumeSearchRateLimit/);
  assert.match(searchPage, /rateLimitError/);
  assert.match(searchShell, /rateLimitError/);
  assert.match(searchModal, /errorBody\?\.error/);
});

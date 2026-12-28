import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { getRateLimitSecret } from "@/lib/env.server.ts";
import {
  buildRateLimitHeaders,
  consumeRateLimitWithRpc,
  getSearchRateLimitConfig,
  hashClientIp,
  resolveClientIpFromHeaders,
  type HeaderLookup,
  type RateLimitRpcRow,
  type SearchRateLimitResult,
} from "./search-rate-limit-core";

export { buildRateLimitHeaders, type SearchRateLimitResult };

const DEV_FALLBACK_RATE_LIMIT_SECRET =
  "priya-boutique-local-dev-search-rate-limit-secret";

function getRateLimitHmacSecret(): string {
  return (
    getRateLimitSecret("search") ?? DEV_FALLBACK_RATE_LIMIT_SECRET
  );
}

function isMissingRateLimitRpcError(code?: string): boolean {
  return code === "PGRST202" || code === "42883";
}

export async function consumeSearchRateLimit(
  headers: HeaderLookup,
  fallbackIp?: string | null,
): Promise<SearchRateLimitResult> {
  const config = getSearchRateLimitConfig();
  const clientIp = resolveClientIpFromHeaders(headers, process.env, fallbackIp);
  const ipHash = hashClientIp(clientIp, getRateLimitHmacSecret());

  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(
        "Supabase admin client unavailable; skipping local search rate limit.",
        error,
      );
      return {
        allowed: true,
        limit: config.limit,
        requestCount: 1,
        remaining: config.limit - 1,
        retryAfterSeconds: 0,
        resetAt: new Date(Date.now() + config.windowSeconds * 1000).toISOString(),
      };
    }
    throw error;
  }

  try {
    return await consumeRateLimitWithRpc(
      async (params) => {
        const result = await admin.rpc("consume_search_rate_limit", params);
        return {
          data: result.data as RateLimitRpcRow[] | RateLimitRpcRow | null,
          error: result.error,
        };
      },
      { ipHash, config, cleanupBatch: 100 },
    );
  } catch (error) {
    // Allow graceful fallback if the migration has not been applied yet.
    const message = error instanceof Error ? error.message : String(error);
    if (
      message.includes("consume_search_rate_limit") &&
      (isMissingRateLimitRpcError("PGRST202") ||
        message.includes("Could not find the function") ||
        message.includes("does not exist"))
    ) {
      console.warn(
        "Search rate limit RPC not found in Supabase; apply migration 20261222000000_search_rate_limit_and_cache.sql.",
      );
      return {
        allowed: true,
        limit: config.limit,
        requestCount: 1,
        remaining: config.limit - 1,
        retryAfterSeconds: 0,
        resetAt: new Date(Date.now() + config.windowSeconds * 1000).toISOString(),
      };
    }
    throw error;
  }
}

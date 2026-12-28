import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { getRateLimitSecret } from "@/lib/env.server.ts";
import {
  buildRateLimitHeaders,
  consumeContactRateLimitWithRpc,
  getContactRateLimitConfig,
  hashClientIp,
  resolveClientIpFromHeaders,
  type ContactRateLimitResult,
  type HeaderLookup,
} from "./contact-rate-limit-core";
import type { RateLimitRpcRow } from "./search-rate-limit-core";

export { buildRateLimitHeaders, type ContactRateLimitResult };

const DEV_FALLBACK_CONTACT_RATE_LIMIT_SECRET =
  "priya-boutique-local-dev-contact-rate-limit-secret";

export class ContactRateLimitUnavailableError extends Error {
  constructor(message = "Contact rate limiting service is unavailable.") {
    super(message);
    this.name = "ContactRateLimitUnavailableError";
  }
}

function getContactRateLimitSecret(): string {
  try {
    return getRateLimitSecret("contact") ?? DEV_FALLBACK_CONTACT_RATE_LIMIT_SECRET;
  } catch {
    throw new ContactRateLimitUnavailableError();
  }
}

export async function consumeContactRateLimit(
  headers: HeaderLookup,
  fallbackIp?: string | null,
): Promise<ContactRateLimitResult> {
  const config = getContactRateLimitConfig();
  const clientIp = resolveClientIpFromHeaders(headers, process.env, fallbackIp);
  const ipHash = hashClientIp(clientIp, getContactRateLimitSecret());
  const isProduction = process.env.NODE_ENV === "production";

  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch (error) {
    if (!isProduction) {
      console.warn(
        "Supabase admin client unavailable; skipping local contact rate limit.",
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
    throw new ContactRateLimitUnavailableError();
  }

  try {
    return await consumeContactRateLimitWithRpc(
      async (params) => {
        const result = await admin.rpc("consume_contact_rate_limit", params);
        return {
          data: result.data as RateLimitRpcRow[] | RateLimitRpcRow | null,
          error: result.error,
        };
      },
      { ipHash, config, cleanupBatch: 100 },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const isMissingRpc =
      message.includes("consume_contact_rate_limit") &&
      (message.includes("Could not find the function") ||
        message.includes("does not exist"));

    if (!isProduction && isMissingRpc) {
      console.warn(
        "Contact rate limit RPC not found in Supabase; apply migration 20261222100000_contact_rate_limit.sql.",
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

    throw new ContactRateLimitUnavailableError(
      `Shared contact rate limit check failed: ${message}`,
    );
  }
}

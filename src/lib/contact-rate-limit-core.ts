import {
  buildRateLimitHeaders,
  consumeRateLimitWithRpc,
  hashClientIp,
  resolveClientIpFromHeaders,
  type HeaderLookup,
  type RateLimitRpcCaller,
  type SearchRateLimitConfig,
  type SearchRateLimitResult,
} from "./search-rate-limit-core.ts";

export {
  buildRateLimitHeaders,
  hashClientIp,
  resolveClientIpFromHeaders,
  type HeaderLookup,
  type RateLimitRpcCaller,
  type SearchRateLimitConfig as ContactRateLimitConfig,
  type SearchRateLimitResult as ContactRateLimitResult,
};

/**
 * Default contact form rate limit: 5 submissions per IP per 10 minutes (600s).
 */
export const DEFAULT_CONTACT_RATE_LIMIT = 5;
export const DEFAULT_CONTACT_RATE_WINDOW_SECONDS = 600;

export function getContactRateLimitConfig(
  env: Record<string, string | undefined> = process.env,
): SearchRateLimitConfig {
  const parsedLimit = Number.parseInt(env.CONTACT_RATE_LIMIT_MAX ?? "", 10);
  const parsedWindow = Number.parseInt(
    env.CONTACT_RATE_LIMIT_WINDOW_SECONDS ?? "",
    10,
  );

  const limit =
    Number.isFinite(parsedLimit) && parsedLimit >= 1 && parsedLimit <= 1_000
      ? parsedLimit
      : DEFAULT_CONTACT_RATE_LIMIT;

  const windowSeconds =
    Number.isFinite(parsedWindow) && parsedWindow >= 1 && parsedWindow <= 86_400
      ? parsedWindow
      : DEFAULT_CONTACT_RATE_WINDOW_SECONDS;

  return { limit, windowSeconds };
}

export async function consumeContactRateLimitWithRpc(
  rpcCaller: RateLimitRpcCaller,
  options: {
    ipHash: string;
    config: SearchRateLimitConfig;
    cleanupBatch?: number;
  },
): Promise<SearchRateLimitResult> {
  return consumeRateLimitWithRpc(rpcCaller, options);
}

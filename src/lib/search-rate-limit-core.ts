import { createHmac } from "node:crypto";
import { isIP } from "node:net";

/**
 * Default autocomplete & full-search rate limit: 120 requests per IP per 60s.
 *
 * Choice rationale:
 * - Client autocomplete debounces at 250ms and full search at 350ms, so an active
 *   shopper typically sends 5-20 requests per minute.
 * - 120 req/min/IP leaves generous headroom for multi-tab browsing and shared
 *   office/mobile NATs while blocking automated scraping or burst abuse.
 */
export const DEFAULT_SEARCH_RATE_LIMIT = 120;
export const DEFAULT_SEARCH_RATE_WINDOW_SECONDS = 60;

export interface SearchRateLimitConfig {
  limit: number;
  windowSeconds: number;
}

export interface SearchRateLimitResult {
  allowed: boolean;
  limit: number;
  requestCount: number;
  remaining: number;
  retryAfterSeconds: number;
  resetAt: string;
}

export interface HeaderLookup {
  get(name: string): string | null;
}

export interface RateLimitRpcRow {
  allowed: boolean;
  request_count: number;
  remaining: number;
  retry_after_seconds: number;
  reset_at: string;
}

export type RateLimitRpcCaller = (params: {
  p_ip_hash: string;
  p_limit: number;
  p_window_seconds: number;
  p_cleanup_batch: number;
}) => Promise<{ data: RateLimitRpcRow[] | RateLimitRpcRow | null; error: { code?: string; message: string } | null }>;

export function getSearchRateLimitConfig(
  env: Record<string, string | undefined> = process.env,
): SearchRateLimitConfig {
  const parsedLimit = Number.parseInt(env.SEARCH_RATE_LIMIT_MAX ?? "", 10);
  const parsedWindow = Number.parseInt(
    env.SEARCH_RATE_LIMIT_WINDOW_SECONDS ?? "",
    10,
  );

  const limit =
    Number.isFinite(parsedLimit) && parsedLimit >= 1 && parsedLimit <= 10_000
      ? parsedLimit
      : DEFAULT_SEARCH_RATE_LIMIT;

  const windowSeconds =
    Number.isFinite(parsedWindow) && parsedWindow >= 1 && parsedWindow <= 3600
      ? parsedWindow
      : DEFAULT_SEARCH_RATE_WINDOW_SECONDS;

  return { limit, windowSeconds };
}

function normalizeCandidateIp(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let candidate = raw.trim();
  if (!candidate) return null;

  // Handle IPv4 with port (e.g. "203.0.113.9:4321")
  const ipv4PortMatch = /^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/.exec(candidate);
  if (ipv4PortMatch) {
    candidate = ipv4PortMatch[1];
  } else if (candidate.startsWith("[") && candidate.includes("]")) {
    // Handle bracketed IPv6 with optional port (e.g. "[::1]:3000")
    candidate = candidate.slice(1, candidate.indexOf("]"));
  }

  return isIP(candidate) !== 0 ? candidate : null;
}

function firstValidIpFromList(headerValue: string | null): string | null {
  if (!headerValue) return null;
  for (const part of headerValue.split(",")) {
    const valid = normalizeCandidateIp(part);
    if (valid) return valid;
  }
  return null;
}

/**
 * Deployment-aware client IP resolver.
 * - On Vercel: trusts `x-vercel-forwarded-for` (set by Vercel Edge), then `x-real-ip`,
 *   then `x-forwarded-for`.
 * - Outside Vercel (local dev / self-hosted): ignores untrusted `x-forwarded-for`
 *   unless `TRUST_PROXY=1` is explicitly configured; otherwise falls back to
 *   `fallbackIp`, `x-real-ip`, or `127.0.0.1`.
 */
export function resolveClientIpFromHeaders(
  headers: HeaderLookup,
  env: Record<string, string | undefined> = process.env,
  fallbackIp?: string | null,
): string {
  const isVercel = env.VERCEL === "1" || Boolean(env.VERCEL_ENV);

  if (isVercel) {
    return (
      firstValidIpFromList(headers.get("x-vercel-forwarded-for")) ??
      normalizeCandidateIp(headers.get("x-real-ip")) ??
      firstValidIpFromList(headers.get("x-forwarded-for")) ??
      normalizeCandidateIp(fallbackIp) ??
      "127.0.0.1"
    );
  }

  if (env.TRUST_PROXY === "1") {
    return (
      firstValidIpFromList(headers.get("x-forwarded-for")) ??
      normalizeCandidateIp(headers.get("x-real-ip")) ??
      normalizeCandidateIp(fallbackIp) ??
      "127.0.0.1"
    );
  }

  return (
    normalizeCandidateIp(fallbackIp) ??
    normalizeCandidateIp(headers.get("x-real-ip")) ??
    "127.0.0.1"
  );
}

export function hashClientIp(ip: string, secret: string): string {
  if (!secret || secret.trim().length < 16) {
    throw new Error("Search rate-limit HMAC secret must be at least 16 characters.");
  }
  return createHmac("sha256", secret).update(ip).digest("hex");
}

export function buildRateLimitHeaders(
  result: SearchRateLimitResult,
): Record<string, string> {
  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": result.resetAt,
  };
  if (!result.allowed) {
    headers["Retry-After"] = String(Math.max(1, result.retryAfterSeconds));
  }
  return headers;
}

export async function consumeRateLimitWithRpc(
  rpcCaller: RateLimitRpcCaller,
  options: {
    ipHash: string;
    config: SearchRateLimitConfig;
    cleanupBatch?: number;
  },
): Promise<SearchRateLimitResult> {
  const { data, error } = await rpcCaller({
    p_ip_hash: options.ipHash,
    p_limit: options.config.limit,
    p_window_seconds: options.config.windowSeconds,
    p_cleanup_batch: options.cleanupBatch ?? 100,
  });

  if (error) {
    throw new Error(`Search rate limit RPC failed: ${error.message}`);
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) {
    throw new Error("Search rate limit RPC returned no row.");
  }

  return {
    allowed: Boolean(row.allowed),
    limit: options.config.limit,
    requestCount: Number(row.request_count),
    remaining: Math.max(0, Number(row.remaining)),
    retryAfterSeconds: Math.max(0, Number(row.retry_after_seconds)),
    resetAt: String(row.reset_at),
  };
}

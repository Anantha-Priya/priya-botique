export const TURNSTILE_SITEVERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";
export const CONTACT_TURNSTILE_ACTION = "contact";

export interface TurnstileVerificationResult {
  ok: boolean;
  status: 200 | 400 | 403 | 503;
  error?: string;
}

export interface TurnstileSiteverifyResponse {
  success: boolean;
  hostname?: string;
  action?: string;
  "error-codes"?: string[];
}

export type TurnstileFetch = (
  url: string,
  init: RequestInit,
) => Promise<Response>;

function normalizeHostname(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return null;
  try {
    if (trimmed.includes("://")) {
      return new URL(trimmed).hostname.toLowerCase();
    }
    return trimmed.split(":")[0] || null;
  } catch {
    return null;
  }
}

export function getExpectedTurnstileHostnames(options: {
  requestHost?: string | null;
  env?: Record<string, string | undefined>;
}): string[] {
  const env = options.env ?? process.env;
  const candidates = [
    options.requestHost,
    env.NEXT_PUBLIC_SITE_URL,
    env.VERCEL_URL,
    env.VERCEL_PROJECT_PRODUCTION_URL,
  ];
  const hosts = new Set<string>();
  for (const candidate of candidates) {
    const normalized = normalizeHostname(candidate);
    if (normalized) hosts.add(normalized);
  }
  return Array.from(hosts);
}

export async function verifyTurnstileTokenWithConfig(options: {
  token: unknown;
  remoteIp?: string;
  requestHost?: string | null;
  env?: Record<string, string | undefined>;
  fetchImpl?: TurnstileFetch;
}): Promise<TurnstileVerificationResult> {
  const env = options.env ?? process.env;
  const isProduction =
    env.NODE_ENV === "production" || env.VERCEL_ENV === "production";
  const siteKey = env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";
  const secretKey = env.TURNSTILE_SECRET_KEY?.trim() ?? "";

  if (!secretKey || !siteKey) {
    if (isProduction) {
      return {
        ok: false,
        status: 503,
        error:
          "Bot verification is temporarily unavailable. Please try again later.",
      };
    }
    // In local development without keys configured, allow only if neither key is set.
    if (!secretKey && !siteKey) {
      return { ok: true, status: 200 };
    }
    return {
      ok: false,
      status: 503,
      error: "Turnstile configuration is incomplete.",
    };
  }

  if (typeof options.token !== "string" || options.token.trim().length === 0) {
    return {
      ok: false,
      status: 400,
      error: "Please complete the verification check before sending your message.",
    };
  }

  const formBody = new URLSearchParams();
  formBody.set("secret", secretKey);
  formBody.set("response", options.token.trim());
  if (options.remoteIp) {
    formBody.set("remoteip", options.remoteIp);
  }

  const fetchFn = options.fetchImpl ?? fetch;
  let response: Response;
  try {
    response = await fetchFn(TURNSTILE_SITEVERIFY_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: formBody.toString(),
    });
  } catch {
    return {
      ok: false,
      status: 503,
      error: "Unable to verify security check right now. Please try again.",
    };
  }

  if (!response.ok) {
    return {
      ok: false,
      status: 503,
      error: "Unable to verify security check right now. Please try again.",
    };
  }

  const payload = (await response
    .json()
    .catch(() => null)) as TurnstileSiteverifyResponse | null;

  if (!payload || payload.success !== true) {
    return {
      ok: false,
      status: 403,
      error: "Security verification failed or expired. Please try again.",
    };
  }

  if (payload.action && payload.action !== CONTACT_TURNSTILE_ACTION) {
    return {
      ok: false,
      status: 403,
      error: "Security verification action mismatch. Please refresh and try again.",
    };
  }

  const expectedHosts = getExpectedTurnstileHostnames({
    requestHost: options.requestHost,
    env,
  });
  const verifiedHost = normalizeHostname(payload.hostname);
  if (expectedHosts.length > 0) {
    if (!verifiedHost || !expectedHosts.includes(verifiedHost)) {
      return {
        ok: false,
        status: 403,
        error: "Security verification hostname mismatch. Please try again.",
      };
    }
  }

  return { ok: true, status: 200 };
}

import "server-only";

import { resolveClientIpFromHeaders, type HeaderLookup } from "./contact-rate-limit-core";
import {
  verifyTurnstileTokenWithConfig,
  type TurnstileVerificationResult,
} from "./contact-turnstile-core";

export async function verifyContactTurnstile(options: {
  token: unknown;
  headers: HeaderLookup;
}): Promise<TurnstileVerificationResult> {
  const remoteIp = resolveClientIpFromHeaders(options.headers, process.env);
  const requestHost =
    options.headers.get("x-forwarded-host") ?? options.headers.get("host");

  return verifyTurnstileTokenWithConfig({
    token: options.token,
    remoteIp,
    requestHost,
    env: process.env,
  });
}

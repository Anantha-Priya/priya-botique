import {
  buildRateLimitHeaders,
  type ContactRateLimitResult,
} from "./contact-rate-limit-core.ts";
import { isHoneypotSubmission } from "./contact-request.ts";
import { contactMessageSchema, type ContactMessage } from "./contact-validation.ts";
import type { TurnstileVerificationResult } from "./contact-turnstile-core.ts";

export interface ContactPostDependencies {
  checkOrigin(request: Request): boolean;
  consumeRateLimit(request: Request): Promise<ContactRateLimitResult>;
  readBody(request: Request): Promise<string | null>;
  verifyTurnstile(
    token: unknown,
    request: Request,
  ): Promise<TurnstileVerificationResult>;
  saveMessage(message: ContactMessage): Promise<{ error: unknown | null }>;
}

export async function handleContactPost(
  request: Request,
  deps: ContactPostDependencies,
): Promise<Response> {
  if (!deps.checkOrigin(request)) {
    return Response.json(
      { error: "Request origin is not allowed." },
      { status: 403 },
    );
  }

  let rateLimit: ContactRateLimitResult;
  try {
    rateLimit = await deps.consumeRateLimit(request);
  } catch {
    return Response.json(
      {
        error:
          "We could not process your message right now. Please try again shortly.",
      },
      { status: 503 },
    );
  }

  const rateLimitHeaders = buildRateLimitHeaders(rateLimit);
  if (!rateLimit.allowed) {
    return Response.json(
      {
        error: `Too many messages. Please wait ${rateLimit.retryAfterSeconds}s and try again.`,
        retryAfter: rateLimit.retryAfterSeconds,
      },
      { status: 429, headers: rateLimitHeaders },
    );
  }

  const bodyText = await deps.readBody(request);
  if (bodyText === null) {
    return Response.json(
      { error: "Request body is too large." },
      { status: 413, headers: rateLimitHeaders },
    );
  }

  let body: unknown;
  try {
    body = JSON.parse(bodyText);
  } catch {
    return Response.json(
      { error: "Submit a valid message." },
      { status: 400, headers: rateLimitHeaders },
    );
  }

  if (isHoneypotSubmission(body)) {
    return Response.json(
      { received: true },
      { status: 202, headers: rateLimitHeaders },
    );
  }

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return Response.json(
      { error: "Submit a valid message." },
      { status: 400, headers: rateLimitHeaders },
    );
  }

  const parsed = contactMessageSchema.safeParse(body);
  if (!parsed.success) {
    const errors = Object.fromEntries(
      parsed.error.issues.map((issue) => [
        String(issue.path[0] ?? "form"),
        issue.message,
      ]),
    );
    const error =
      parsed.error.issues[0]?.message ?? "Check the form fields and try again.";
    return Response.json(
      { error, errors },
      { status: 400, headers: rateLimitHeaders },
    );
  }

  const turnstileToken = (body as Record<string, unknown>).turnstileToken;
  const verification = await deps.verifyTurnstile(turnstileToken, request);
  if (!verification.ok) {
    return Response.json(
      { error: verification.error ?? "Security verification failed." },
      { status: verification.status, headers: rateLimitHeaders },
    );
  }

  try {
    const { error } = await deps.saveMessage(parsed.data);
    if (error) throw error;
  } catch {
    console.error("Unable to save a customer contact enquiry.");
    return Response.json(
      {
        error:
          "We could not save your message right now. Please try again shortly.",
      },
      { status: 500, headers: rateLimitHeaders },
    );
  }

  return Response.json(
    { received: true },
    { status: 201, headers: rateLimitHeaders },
  );
}

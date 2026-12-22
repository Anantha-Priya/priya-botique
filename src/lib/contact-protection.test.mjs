import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  consumeContactRateLimitWithRpc,
  hashClientIp,
  resolveClientIpFromHeaders,
} from "./contact-rate-limit-core.ts";
import { handleContactPost } from "./contact-post-handler.ts";
import { verifyTurnstileTokenWithConfig } from "./contact-turnstile-core.ts";

function createSharedContactRpcStore() {
  const buckets = new Map();
  let nowSeconds = 1_700_000_000;

  return {
    advanceTime(seconds) {
      nowSeconds += seconds;
    },
    async rpc({ p_ip_hash, p_limit, p_window_seconds }) {
      const bucketStart =
        Math.floor(nowSeconds / p_window_seconds) * p_window_seconds;
      const expiresAt = bucketStart + p_window_seconds;
      const key = `${p_ip_hash}:${bucketStart}`;
      const count = (buckets.get(key) ?? 0) + 1;
      buckets.set(key, count);
      const allowed = count <= p_limit;

      return {
        data: [
          {
            allowed,
            request_count: count,
            remaining: Math.max(0, p_limit - count),
            retry_after_seconds: allowed
              ? 0
              : Math.max(1, expiresAt - nowSeconds),
            reset_at: new Date(expiresAt * 1000).toISOString(),
          },
        ],
        error: null,
      };
    },
  };
}

function makeContactRequest(body, headers = {}) {
  return new Request("https://priyaboutique.example/api/contact", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://priyaboutique.example",
      host: "priyaboutique.example",
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

const validPayload = {
  fullName: "Priya Customer",
  email: "customer@example.com",
  subject: "Order Enquiry",
  orderId: "ORD-101",
  message: "Could you please share the delivery update for my order?",
  website: "",
  turnstileToken: "valid-turnstile-token",
};

test("shared contact rate limit works across simulated server instances and expires after window", async () => {
  const sharedDb = createSharedContactRpcStore();
  const config = { limit: 3, windowSeconds: 600 };
  const secret = "contact-test-hmac-secret-32-bytes!!";
  const ipHash = hashClientIp("203.0.113.55", secret);

  // Instance A handles 2 requests, Instance B handles 1 -> total 3 allowed
  assert.equal(
    (await consumeContactRateLimitWithRpc(sharedDb.rpc, { ipHash, config })).allowed,
    true,
  );
  assert.equal(
    (await consumeContactRateLimitWithRpc(sharedDb.rpc, { ipHash, config })).allowed,
    true,
  );
  assert.equal(
    (await consumeContactRateLimitWithRpc(sharedDb.rpc, { ipHash, config })).allowed,
    true,
  );

  // Instance B receives 4th request -> blocked
  const blocked = await consumeContactRateLimitWithRpc(sharedDb.rpc, {
    ipHash,
    config,
  });
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds >= 1);

  // After window expires, Instance A allows again
  sharedDb.advanceTime(601);
  const reset = await consumeContactRateLimitWithRpc(sharedDb.rpc, {
    ipHash,
    config,
  });
  assert.equal(reset.allowed, true);
  assert.equal(reset.remaining, 2);
});

test("concurrent contact rate-limit requests cannot bypass the limit", async () => {
  const sharedDb = createSharedContactRpcStore();
  const config = { limit: 5, windowSeconds: 600 };
  const ipHash = hashClientIp(
    "203.0.113.77",
    "contact-test-hmac-secret-32-bytes!!",
  );

  const results = await Promise.all(
    Array.from({ length: 10 }, () =>
      consumeContactRateLimitWithRpc(sharedDb.rpc, { ipHash, config }),
    ),
  );
  assert.equal(results.filter((r) => r.allowed).length, 5);
  assert.equal(results.filter((r) => !r.allowed).length, 5);
});

test("Turnstile fails closed in production when keys are missing", async () => {
  const result = await verifyTurnstileTokenWithConfig({
    token: "any-token",
    requestHost: "priyaboutique.example",
    env: { NODE_ENV: "production" },
  });
  assert.equal(result.ok, false);
  assert.equal(result.status, 503);
});

test("Turnstile validates token, success, action, hostname, and verification outages", async () => {
  const env = {
    NODE_ENV: "production",
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: "site-key",
    TURNSTILE_SECRET_KEY: "secret-key",
  };

  // Missing token -> 400
  const missing = await verifyTurnstileTokenWithConfig({
    token: "",
    requestHost: "priyaboutique.example",
    env,
  });
  assert.equal(missing.ok, false);
  assert.equal(missing.status, 400);

  // Failed verification -> 403
  const invalid = await verifyTurnstileTokenWithConfig({
    token: "bad-token",
    requestHost: "priyaboutique.example",
    env,
    fetchImpl: async () =>
      new Response(JSON.stringify({ success: false }), { status: 200 }),
  });
  assert.equal(invalid.ok, false);
  assert.equal(invalid.status, 403);

  // Hostname mismatch -> 403
  const wrongHost = await verifyTurnstileTokenWithConfig({
    token: "token",
    requestHost: "priyaboutique.example",
    env,
    fetchImpl: async () =>
      new Response(
        JSON.stringify({
          success: true,
          action: "contact",
          hostname: "evil.example",
        }),
        { status: 200 },
      ),
  });
  assert.equal(wrongHost.ok, false);
  assert.equal(wrongHost.status, 403);

  // Action mismatch -> 403
  const wrongAction = await verifyTurnstileTokenWithConfig({
    token: "token",
    requestHost: "priyaboutique.example",
    env,
    fetchImpl: async () =>
      new Response(
        JSON.stringify({
          success: true,
          action: "login",
          hostname: "priyaboutique.example",
        }),
        { status: 200 },
      ),
  });
  assert.equal(wrongAction.ok, false);
  assert.equal(wrongAction.status, 403);

  // Network outage -> 503
  const outage = await verifyTurnstileTokenWithConfig({
    token: "token",
    requestHost: "priyaboutique.example",
    env,
    fetchImpl: async () => {
      throw new Error("network down");
    },
  });
  assert.equal(outage.ok, false);
  assert.equal(outage.status, 503);

  // Valid -> 200
  const valid = await verifyTurnstileTokenWithConfig({
    token: "good-token",
    requestHost: "priyaboutique.example",
    env,
    fetchImpl: async () =>
      new Response(
        JSON.stringify({
          success: true,
          action: "contact",
          hostname: "priyaboutique.example",
        }),
        { status: 200 },
      ),
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.status, 200);
});

test("handleContactPost enforces rate limit & Turnstile before DB insert, and handles DB/validation failures", async () => {
  const sharedDb = createSharedContactRpcStore();
  let savedCount = 0;

  const makeDeps = (overrides = {}) => ({
    checkOrigin: () => true,
    consumeRateLimit: async (req) => {
      const ip = resolveClientIpFromHeaders(req.headers, { VERCEL: "1" });
      const ipHash = hashClientIp(ip, "contact-test-hmac-secret-32-bytes!!");
      return consumeContactRateLimitWithRpc(sharedDb.rpc, {
        ipHash,
        config: { limit: 2, windowSeconds: 600 },
      });
    },
    readBody: async (req) => req.text(),
    verifyTurnstile: async (token) =>
      token === "valid-turnstile-token"
        ? { ok: true, status: 200 }
        : { ok: false, status: 403, error: "Invalid CAPTCHA" },
    saveMessage: async () => {
      savedCount += 1;
      return { error: null };
    },
    ...overrides,
  });

  // 1. Invalid form data -> 400, never calls DB
  const invalidFormRes = await handleContactPost(
    makeContactRequest({ ...validPayload, email: "bad-email" }),
    makeDeps(),
  );
  assert.equal(invalidFormRes.status, 400);
  assert.equal(savedCount, 0);

  // 2. Failed CAPTCHA -> 403, never calls DB
  const badCaptchaRes = await handleContactPost(
    makeContactRequest({ ...validPayload, turnstileToken: "bad" }),
    makeDeps(),
  );
  assert.equal(badCaptchaRes.status, 403);
  assert.equal(savedCount, 0);

  // 3. Exceeding rate limit -> 429 + Retry-After, never calls DB
  const rateLimitedRes = await handleContactPost(
    makeContactRequest(validPayload),
    makeDeps(),
  );
  assert.equal(rateLimitedRes.status, 429);
  assert.ok(rateLimitedRes.headers.get("Retry-After"));
  assert.equal(savedCount, 0);

  // 4. Rate-limit DB unavailable -> 503 fail closed
  const rlOutageRes = await handleContactPost(
    makeContactRequest(validPayload),
    makeDeps({
      consumeRateLimit: async () => {
        throw new Error("DB down");
      },
    }),
  );
  assert.equal(rlOutageRes.status, 503);

  // 5. After window resets, DB save failure -> 500
  sharedDb.advanceTime(601);
  const dbErrorRes = await handleContactPost(
    makeContactRequest(validPayload),
    makeDeps({
      saveMessage: async () => ({ error: new Error("insert failed") }),
    }),
  );
  assert.equal(dbErrorRes.status, 500);

  // 6. Successful submission -> 201
  const okRes = await handleContactPost(
    makeContactRequest(validPayload),
    makeDeps(),
  );
  assert.equal(okRes.status, 201);
  assert.equal(savedCount, 1);
});

test("ContactForm preserves entered form fields on error and integrates Turnstile", () => {
  const contactFormSource = readFileSync(
    new URL("../components/contact/contact-form.tsx", import.meta.url),
    "utf8",
  );
  const resetMatches = contactFormSource.match(/formRef\.current\?\.reset\(\)/g) ?? [];
  assert.equal(resetMatches.length, 1);
  assert.match(contactFormSource, /NEXT_PUBLIC_TURNSTILE_SITE_KEY/);
  assert.match(contactFormSource, /turnstileToken/);
  assert.match(contactFormSource, /resetTurnstileWidget\(\)/);
});

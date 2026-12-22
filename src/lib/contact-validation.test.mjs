import assert from "node:assert/strict";
import test from "node:test";
import { contactMessageSchema } from "./contact-validation.ts";
import { insertContactMessage, toContactMessageRow } from "./contact-database.ts";
import { hasAllowedDeclaredSize, isHoneypotSubmission, readLimitedBody } from "./contact-request.ts";
import {
  consumeContactRateLimitWithRpc,
  getContactRateLimitConfig,
  hashClientIp,
} from "./contact-rate-limit-core.ts";

const validMessage = {
  fullName: "Priya Customer",
  email: "customer@example.com",
  subject: "Order Enquiry",
  orderId: "",
  message: "I would like to ask about an order.",
};

test("contact form accepts valid submissions and normalizes optional order ID", () => {
  const parsed = contactMessageSchema.parse(validMessage);
  assert.deepEqual(parsed, { ...validMessage, orderId: null });
  assert.deepEqual(contactMessageSchema.parse(parsed), parsed);
});

test("customer details shown in the reported form pass the shared schema", () => {
  assert.equal(contactMessageSchema.safeParse({
    fullName: "Shiney",
    email: "shiney123@gmail.com",
    subject: "Order Enquiry",
    orderId: "",
    message: "Please help me with my recent order.",
  }).success, true);
});

test("validated contact data maps to the Supabase table column names", () => {
  const message = contactMessageSchema.parse(validMessage);
  assert.deepEqual(toContactMessageRow(message), {
    full_name: "Priya Customer",
    email: "customer@example.com",
    subject: "Order Enquiry",
    order_id: null,
    message: "I would like to ask about an order.",
  });
});

test("contact database writer success and errors are returned to the caller", async () => {
  const message = contactMessageSchema.parse(validMessage);
  let insertedRow;
  const success = await insertContactMessage({
    insert(row) {
      insertedRow = row;
      return Promise.resolve({ error: null });
    },
  }, message);
  assert.deepEqual(success, { error: null });
  assert.equal(insertedRow.full_name, "Priya Customer");

  const databaseError = new Error("database unavailable");
  const failure = await insertContactMessage({
    insert() {
      return Promise.resolve({ error: databaseError });
    },
  }, message);
  assert.equal(failure.error, databaseError);
});

test("contact form rejects missing required fields and invalid email/subject", () => {
  assert.equal(contactMessageSchema.safeParse({}).success, false);
  assert.equal(contactMessageSchema.safeParse({ ...validMessage, email: "not-an-email" }).success, false);
  assert.equal(contactMessageSchema.safeParse({ ...validMessage, subject: "Unlisted request" }).success, false);
});

test("contact form enforces message length limits", () => {
  assert.equal(contactMessageSchema.safeParse({ ...validMessage, message: "Too short" }).success, false);
  assert.equal(contactMessageSchema.safeParse({ ...validMessage, message: "a".repeat(5001) }).success, false);
});

test("request body size checks reject oversized and malformed lengths", async () => {
  assert.equal(hasAllowedDeclaredSize("8192"), true);
  assert.equal(hasAllowedDeclaredSize("8193"), false);
  assert.equal(hasAllowedDeclaredSize("nope"), false);
  assert.equal(await readLimitedBody(new Request("https://example.test", { method: "POST", body: "12345" }), 4), null);
});

test("contact honeypot identifies filled spam field", () => {
  assert.equal(isHoneypotSubmission({ website: "" }), false);
  assert.equal(isHoneypotSubmission({ website: "spam" }), true);
});

test("contact rate limit config defaults to 5 attempts per 600s and enforces shared RPC limits", async () => {
  assert.deepEqual(getContactRateLimitConfig({}), {
    limit: 5,
    windowSeconds: 600,
  });

  const buckets = new Map();
  let nowSeconds = 1_700_000_000;
  const rpc = async ({ p_ip_hash, p_limit, p_window_seconds }) => {
    const bucketStart = Math.floor(nowSeconds / p_window_seconds) * p_window_seconds;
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
          retry_after_seconds: allowed ? 0 : bucketStart + p_window_seconds - nowSeconds,
          reset_at: new Date((bucketStart + p_window_seconds) * 1000).toISOString(),
        },
      ],
      error: null,
    };
  };

  const ipHash = hashClientIp("203.0.113.5", "test-secret-at-least-32-bytes-long");
  const config = { limit: 5, windowSeconds: 600 };

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const res = await consumeContactRateLimitWithRpc(rpc, { ipHash, config });
    assert.equal(res.allowed, true);
  }
  const blocked = await consumeContactRateLimitWithRpc(rpc, { ipHash, config });
  assert.equal(blocked.allowed, false);

  nowSeconds += 601;
  const afterWindow = await consumeContactRateLimitWithRpc(rpc, { ipHash, config });
  assert.equal(afterWindow.allowed, true);
});

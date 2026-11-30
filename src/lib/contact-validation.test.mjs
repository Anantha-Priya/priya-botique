import assert from "node:assert/strict";
import test from "node:test";
import { contactMessageSchema } from "./contact-validation.ts";
import { insertContactMessage, toContactMessageRow } from "./contact-database.ts";
import { hasAllowedDeclaredSize, isHoneypotSubmission, readLimitedBody } from "./contact-request.ts";
import { isContactRateLimited } from "./contact-rate-limit.ts";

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

test("contact rate limit allows five attempts and rejects the next within the window", () => {
  const key = `contact-test-${crypto.randomUUID()}`;
  for (let attempt = 0; attempt < 5; attempt += 1) assert.equal(isContactRateLimited(key, 1000 + attempt), false);
  assert.equal(isContactRateLimited(key, 1005), true);
  assert.equal(isContactRateLimited(key, 10 * 60 * 1000 + 1001), false);
});

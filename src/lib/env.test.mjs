import assert from "node:assert/strict";
import test from "node:test";
import {
  getCloudinaryConfiguration,
  getRateLimitSecret,
  getSupabaseAdminSecret,
  validatePrivateEnvironment,
} from "./env-validation.ts";
import { validatePublicEnvironment } from "./supabase/env.ts";

const validPublicEnvironment = {
  NEXT_PUBLIC_SITE_URL: "https://shop.example.test",
  NEXT_PUBLIC_SUPABASE_URL: "https://project.example.test",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "synthetic-publishable-key",
};

test("requires NEXT_PUBLIC_SITE_URL", () => {
  const environment = { ...validPublicEnvironment };
  delete environment.NEXT_PUBLIC_SITE_URL;
  assert.throws(() => validatePublicEnvironment(environment), /NEXT_PUBLIC_SITE_URL/);
});

test("requires NEXT_PUBLIC_SUPABASE_URL", () => {
  const environment = { ...validPublicEnvironment };
  delete environment.NEXT_PUBLIC_SUPABASE_URL;
  assert.throws(() => validatePublicEnvironment(environment), /NEXT_PUBLIC_SUPABASE_URL/);
});

test("requires NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", () => {
  const environment = { ...validPublicEnvironment };
  delete environment.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  assert.throws(
    () => validatePublicEnvironment(environment),
    /NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY/,
  );
});

test("rejects invalid public URL values", () => {
  assert.throws(
    () => validatePublicEnvironment({ ...validPublicEnvironment, NEXT_PUBLIC_SITE_URL: "not a url" }),
    /NEXT_PUBLIC_SITE_URL/,
  );
  assert.throws(
    () => validatePublicEnvironment({ ...validPublicEnvironment, NEXT_PUBLIC_SUPABASE_URL: "ftp://project.example.test" }),
    /NEXT_PUBLIC_SUPABASE_URL/,
  );
});

test("accepts valid public configuration", () => {
  assert.deepEqual(validatePublicEnvironment(validPublicEnvironment), validPublicEnvironment);
});

test("allows private integrations to be disabled, and requires their settings when enabled", () => {
  assert.equal(getCloudinaryConfiguration({}), null);
  assert.throws(
    () => getCloudinaryConfiguration({ CLOUDINARY_CLOUD_NAME: "synthetic-cloud" }),
    /CLOUDINARY_API_KEY.*CLOUDINARY_API_SECRET/,
  );
  assert.throws(
    () => validatePrivateEnvironment({}, ["TURNSTILE_SECRET_KEY"]),
    /TURNSTILE_SECRET_KEY/,
  );
  assert.throws(() => getSupabaseAdminSecret({}), /SUPABASE_SECRET_KEY/);
});

test("rejects production rate limiting without a configured private secret", () => {
  assert.throws(
    () => getRateLimitSecret("search", { NODE_ENV: "production" }),
    /SEARCH_RATE_LIMIT_SECRET/,
  );
});

test("accepts configured private values without including values in validation errors", () => {
  const syntheticSecret = "synthetic-private-secret-value";
  assert.doesNotThrow(() =>
    validatePrivateEnvironment(
      { ADMIN_SIGNING_SECRET: "x".repeat(32) },
      ["ADMIN_SIGNING_SECRET"],
    ),
  );
  assert.equal(
    getSupabaseAdminSecret({ SUPABASE_SERVICE_ROLE_KEY: syntheticSecret }),
    syntheticSecret,
  );
  assert.throws(
    () => validatePrivateEnvironment({ ADMIN_SIGNING_SECRET: "too-short" }, ["ADMIN_SIGNING_SECRET"]),
    (error) => error instanceof Error && !error.message.includes("too-short"),
  );
});

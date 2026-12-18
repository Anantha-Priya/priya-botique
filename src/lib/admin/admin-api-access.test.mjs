import assert from "node:assert/strict";
import test from "node:test";
import { resolveAdminApiAccess } from "./admin-api-access.ts";

test("unauthenticated requests receive a sign-in response", async () => {
  const result = await resolveAdminApiAccess(async () => ({
    user: null,
    isAdmin: false,
  }), () => assert.fail("Unexpected context error"));

  assert.deepEqual(result, {
    authorized: false,
    status: 401,
    message: "Please sign in to continue.",
  });
});

test("authenticated non-admin requests receive a forbidden response", async () => {
  const result = await resolveAdminApiAccess(async () => ({
    user: { id: "customer-1" },
    isAdmin: false,
  }), () => assert.fail("Unexpected context error"));

  assert.deepEqual(result, {
    authorized: false,
    status: 403,
    message: "Administrator access is required.",
  });
});

test("authorized admin requests continue with the admin context", async () => {
  const admin = { user: { id: "admin-1" }, isAdmin: true };
  const result = await resolveAdminApiAccess(async () => admin, () =>
    assert.fail("Unexpected context error"),
  );

  assert.deepEqual(result, { authorized: true, admin });
});

test("unexpected context failures return a generic server error", async () => {
  const error = new Error("database credentials must not be exposed");
  let loggedError;
  const result = await resolveAdminApiAccess(
    async () => {
      throw error;
    },
    (caught) => {
      loggedError = caught;
    },
  );

  assert.equal(loggedError, error);
  assert.deepEqual(result, {
    authorized: false,
    status: 500,
    message: "Unable to verify administrator access.",
  });
  assert.equal(JSON.stringify(result).includes(error.message), false);
});

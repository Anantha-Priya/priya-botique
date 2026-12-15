import assert from "node:assert/strict";
import test from "node:test";
import {
  signDeletePermissionPayload,
  verifyDeletePermissionSignature,
} from "./delete-permission-signing.ts";

const secret = "a".repeat(32);

test("signs and verifies a delete-permission payload", () => {
  const payload = "encoded-admin-permission-payload";
  const signature = signDeletePermissionPayload(payload, secret);

  assert.equal(verifyDeletePermissionSignature(payload, signature, secret), true);
});

test("rejects modified payloads, signatures, and keys", () => {
  const payload = "encoded-admin-permission-payload";
  const signature = signDeletePermissionPayload(payload, secret);

  assert.equal(
    verifyDeletePermissionSignature(`${payload}.modified`, signature, secret),
    false,
  );
  assert.equal(
    verifyDeletePermissionSignature(payload, `${signature}x`, secret),
    false,
  );
  assert.equal(
    verifyDeletePermissionSignature(payload, signature, "b".repeat(32)),
    false,
  );
});

test("requires a configured signing secret of at least 32 bytes", () => {
  assert.throws(
    () => signDeletePermissionPayload("payload", undefined),
    /ADMIN_SIGNING_SECRET/,
  );
  assert.throws(
    () => verifyDeletePermissionSignature("payload", "signature", undefined),
    /ADMIN_SIGNING_SECRET/,
  );
  assert.throws(
    () => signDeletePermissionPayload("payload", "short"),
    /at least 32 bytes/,
  );
  assert.throws(
    () => signDeletePermissionPayload("payload", " ".repeat(32)),
    /ADMIN_SIGNING_SECRET/,
  );
});

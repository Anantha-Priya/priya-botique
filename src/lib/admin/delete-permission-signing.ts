import { createHmac, timingSafeEqual } from "node:crypto";

const MIN_SECRET_BYTES = 32;

function validateSigningSecret(secret: string | undefined): string {
  if (
    !secret ||
    secret.trim() !== secret ||
    Buffer.byteLength(secret, "utf8") < MIN_SECRET_BYTES
  ) {
    throw new Error(
      "ADMIN_SIGNING_SECRET must be configured with at least 32 bytes.",
    );
  }

  return secret;
}

export function signDeletePermissionPayload(
  encodedPayload: string,
  secret: string | undefined,
): string {
  return createHmac("sha256", validateSigningSecret(secret))
    .update(encodedPayload)
    .digest("base64url");
}

export function verifyDeletePermissionSignature(
  encodedPayload: string,
  providedSignature: string,
  secret: string | undefined,
): boolean {
  const expectedSignature = signDeletePermissionPayload(encodedPayload, secret);
  const expected = Buffer.from(expectedSignature);
  const provided = Buffer.from(providedSignature);

  return (
    expected.length === provided.length && timingSafeEqual(expected, provided)
  );
}

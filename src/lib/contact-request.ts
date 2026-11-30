export const MAX_CONTACT_BODY_BYTES = 8 * 1024;

export function hasAllowedDeclaredSize(value: string | null, maxBytes = MAX_CONTACT_BODY_BYTES) {
  return !value || (/^\d+$/.test(value) && Number(value) <= maxBytes);
}

export async function readLimitedBody(request: Request, maxBytes = MAX_CONTACT_BODY_BYTES): Promise<string | null> {
  if (!hasAllowedDeclaredSize(request.headers.get("content-length"), maxBytes) || !request.body) return null;

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

export function isHoneypotSubmission(value: unknown): boolean {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const honeypot = (value as Record<string, unknown>).website;
  return typeof honeypot === "string" && honeypot.trim().length > 0;
}

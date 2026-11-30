const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

type Entry = { count: number; resetAt: number };
const attempts = new Map<string, Entry>();

/** Best-effort per-process protection; a shared rate-limit service can replace this if needed. */
export function isContactRateLimited(key: string, now = Date.now()): boolean {
  const current = attempts.get(key);
  if (!current || current.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }

  if (current.count >= MAX_ATTEMPTS) return true;
  current.count += 1;
  return false;
}

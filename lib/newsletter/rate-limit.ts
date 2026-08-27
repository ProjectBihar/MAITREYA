const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 8;

const hits = new Map<string, { count: number; windowStart: number }>();

/** Best-effort in-memory rate limit (per server instance). */
export function isSubscribeRateLimited(key: string): boolean {
  const now = Date.now();
  const entry = hits.get(key);

  if (!entry || now - entry.windowStart > WINDOW_MS) {
    hits.set(key, { count: 1, windowStart: now });
    return false;
  }

  if (entry.count >= MAX_PER_WINDOW) {
    return true;
  }

  entry.count += 1;
  return false;
}

const contactHits = new Map<string, { count: number; windowStart: number }>();
const CONTACT_MAX = 5;

export function isContactRateLimited(key: string): boolean {
  const now = Date.now();
  const entry = contactHits.get(key);

  if (!entry || now - entry.windowStart > WINDOW_MS) {
    contactHits.set(key, { count: 1, windowStart: now });
    return false;
  }

  if (entry.count >= CONTACT_MAX) {
    return true;
  }

  entry.count += 1;
  return false;
}

const viewHits = new Map<string, { count: number; windowStart: number }>();
const VIEW_MAX = 40;

export function isViewRateLimited(key: string): boolean {
  const now = Date.now();
  const entry = viewHits.get(key);

  if (!entry || now - entry.windowStart > WINDOW_MS) {
    viewHits.set(key, { count: 1, windowStart: now });
    return false;
  }

  if (entry.count >= VIEW_MAX) {
    return true;
  }

  entry.count += 1;
  return false;
}

export function clientIpFromRequest(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() ?? "unknown";
  }

  return request.headers.get("x-real-ip") ?? "unknown";
}

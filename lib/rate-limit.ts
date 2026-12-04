interface Bucket {
  count: number
  resetAt: number
}

const globalStore = globalThis as unknown as { __resqRateLimit?: Map<string, Bucket> }
const buckets = (globalStore.__resqRateLimit ??= new Map<string, Bucket>())

export interface RateLimitResult {
  ok: boolean
  remaining: number
  retryAfterSeconds: number
}

/**
 * Fixed-window limiter. Per-process only — enough to blunt accidental floods and
 * scripted abuse on a single instance; use a shared store if you scale out.
 */
export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now()
  const bucket = buckets.get(key)

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return { ok: true, remaining: limit - 1, retryAfterSeconds: Math.ceil(windowMs / 1000) }
  }

  bucket.count += 1
  if (bucket.count > limit) {
    return { ok: false, remaining: 0, retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000) }
  }

  return {
    ok: true,
    remaining: Math.max(0, limit - bucket.count),
    retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000),
  }
}

export function clientKey(request: Request, scope: string) {
  const forwarded = request.headers.get("x-forwarded-for")
  const ip = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local"
  return `${scope}:${ip}`
}

if (buckets.size > 5000) buckets.clear()

/**
 * Centralized config. In production, use env vars (e.g. Zod) and secrets manager.
 */
export const config = {
  redis: {
    url: process.env.REDIS_URL ?? "redis://localhost:6379",
  },
  webhooks: {
    /** HMAC secret shared with provider; must match signature computation. */
    hmacSecret: process.env.WEBHOOK_HMAC_SECRET ?? "change-me-in-production",
    /** Replay window in seconds (only accept timestamps within this window). */
    replayWindowSeconds: 5 * 60, // 5 min
  },
} as const;

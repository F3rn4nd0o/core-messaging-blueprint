import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { createHmac, timingSafeEqual } from "crypto";

const HEADER_SIGNATURE = "x-webhook-signature";
const HEADER_TIMESTAMP = "x-webhook-timestamp";
const REPLAY_PREFIX = "webhook:replay:";

export interface HmacReplayOptions {
  /** Secret used to compute/verify HMAC-SHA256 (must match provider). */
  secret: string;
  /** Replay window in seconds (e.g. 300 = 5 min). Requests with timestamp outside window are rejected. */
  replayWindowSeconds: number;
  /** Optional: Redis for distributed replay check. Multiple pods share the same "seen" set. */
  redis?: { get(key: string): Promise<string | null>; set(key: string, val: string, px?: number): Promise<unknown> };
}

function computeHmac(secret: string, body: string): string {
  return createHmac("sha256", secret).update(body, "utf8").digest("hex");
}

function safeCompare(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/** In-memory replay store when Redis is not set. Single-instance only; at scale use Redis so all pods reject the same replay. */
const inMemorySeen = new Set<string>();

async function isReplay(nonce: string, options: HmacReplayOptions): Promise<boolean> {
  const key = `${REPLAY_PREFIX}${nonce}`;
  if (options.redis) {
    const seen = await options.redis.get(key);
    if (seen) return true;
    await options.redis.set(key, "1", options.replayWindowSeconds * 1000 * 2);
    return false;
  }
  if (inMemorySeen.has(nonce)) return true;
  inMemorySeen.add(nonce);
  setTimeout(() => inMemorySeen.delete(nonce), options.replayWindowSeconds * 1000 * 2);
  return false;
}

declare module "fastify" {
  interface FastifyRequest {
    rawBody?: string;
  }
}

export async function hmacReplayPlugin(
  instance: FastifyInstance,
  opts: HmacReplayOptions
): Promise<void> {
  const secret = opts.secret;
  const windowSec = opts.replayWindowSeconds;
  const toleranceSec = 60; // 1 min clock skew

  // Capture raw body for HMAC: provider signs the exact payload bytes. We parse JSON after verification.
  instance.addContentTypeParser("application/json", { parseAs: "string" }, (req, body, done) => {
    const raw = (body as string) ?? "";
    (req as FastifyRequest & { rawBody?: string }).rawBody = raw;
    try {
      done(null, raw ? (JSON.parse(raw) as unknown) : {});
    } catch {
      done(null, {});
    }
  });

  instance.decorate(
    "verifyWebhookHmac",
    function (rawBody: string, signature: string, timestamp: string): boolean {
      const expected = computeHmac(secret, rawBody);
      if (!safeCompare(signature, expected)) return false;
      const ts = parseInt(timestamp, 10);
      if (Number.isNaN(ts)) return false;
      const now = Math.floor(Date.now() / 1000);
      if (ts < now - windowSec || ts > now + toleranceSec) return false;
      return true;
    }
  );

  instance.addHook("preValidation", async (request: FastifyRequest, reply: FastifyReply) => {
    const signature = request.headers[HEADER_SIGNATURE] as string | undefined;
    const timestamp = request.headers[HEADER_TIMESTAMP] as string | undefined;
    if (!signature?.trim() || !timestamp?.trim()) {
      return reply.status(401).send({ error: "Missing x-webhook-signature or x-webhook-timestamp" });
    }
    const rawBody = request.rawBody ?? "";
    const isValid = (instance as FastifyInstance & { verifyWebhookHmac: (a: string, b: string, c: string) => boolean })
      .verifyWebhookHmac(rawBody, signature.trim(), timestamp.trim());
    if (!isValid) {
      return reply.status(401).send({ error: "Invalid signature or timestamp out of window" });
    }
    const nonce = `${timestamp}:${signature.slice(0, 16)}`;
    const replayed = await isReplay(nonce, opts);
    if (replayed) return reply.status(409).send({ error: "Replay detected" });
  });
}

import type { SendMessageRequest, SendMessageResult } from "../domain/types.js";

/**
 * Abstract base for all messaging providers (WhatsApp, SMS, Email).
 * High-scale: each provider is stateless; credentials are resolved at send time
 * to support key rotation and per-tenant provider assignment without redeploy.
 */
export abstract class MessagingProvider {
  abstract readonly channel: SendMessageRequest["channel"];
  abstract readonly providerKey: string;

  /**
   * Send a message. Implementations must be idempotent-friendly when
   * externalId or idempotencyKey is provided (retries at scale).
   */
  abstract send(request: SendMessageRequest, credentials: unknown): Promise<SendMessageResult>;

  /**
   * Optional health check for circuit-breaker or readiness probes.
   */
  async healthCheck?(_credentials: unknown): Promise<boolean> {
    return true;
  }
}

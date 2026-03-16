/**
 * Domain types for messaging. Keeps use-cases and adapters independent of transport.
 */

export type Channel = "whatsapp" | "sms" | "email";

export interface SendMessageRequest {
  channel: Channel;
  to: string;
  body: string;
  /** Optional template id for channels that support it (e.g. WhatsApp). */
  templateId?: string | null;
  /** Provider-specific options (e.g. from address for email). */
  options?: Record<string, unknown>;
}

export interface SendMessageResult {
  externalId: string;
  accepted: boolean;
}

export interface ProviderContext {
  tenantId: string;
  channel: Channel;
  /** Optional scope (e.g. company/user) for multi-tenant resolution. */
  scopeKey?: string | null;
}

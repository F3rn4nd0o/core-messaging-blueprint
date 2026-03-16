import type { ProviderContext } from "../domain/types.js";
import type { MessagingProvider } from "./messaging-provider.js";

/**
 * Resolves which provider to use for a given tenant + channel (and optional scope).
 * High-scale: we use an in-memory map here; in production inject a repository that
 * reads from DB or config API, or use Redis to cache (tenant, channel) -> providerKey
 * for low latency and to avoid DB on every send.
 */
export class ProviderRegistry {
  private byKey = new Map<string, MessagingProvider>();
  /** (tenantId, channel, scopeKey?) -> providerKey. In production: DB or config API. */
  private resolutionTable = new Map<string, string>();

  register(provider: MessagingProvider): void {
    this.byKey.set(provider.providerKey, provider);
  }

  /**
   * Resolve provider key for context. Prefer tenant+channel+scope; fallback tenant+channel.
   */
  resolveKey(context: ProviderContext): string {
    const { tenantId, channel, scopeKey } = context;
    const withScope = scopeKey ? `${tenantId}:${channel}:${scopeKey}` : `${tenantId}:${channel}`;
    const withoutScope = `${tenantId}:${channel}`;
    const key =
      this.resolutionTable.get(withScope) ??
      this.resolutionTable.get(withoutScope) ??
      this.getDefaultForChannel(channel);
    return key;
  }

  getProvider(providerKey: string): MessagingProvider | undefined {
    return this.byKey.get(providerKey);
  }

  /** Bind tenant(+scope) to a provider key. Used by config/bootstrap. */
  bind(context: ProviderContext, providerKey: string): void {
    const { tenantId, channel, scopeKey } = context;
    const k = scopeKey ? `${tenantId}:${channel}:${scopeKey}` : `${tenantId}:${channel}`;
    this.resolutionTable.set(k, providerKey);
  }

  private getDefaultForChannel(channel: ProviderContext["channel"]): string {
    const defaults: Record<ProviderContext["channel"], string> = {
      whatsapp: "whatsapp_cloud",
      sms: "sms_gateway",
      email: "email_smtp",
    };
    return defaults[channel] ?? "sms_gateway";
  }
}

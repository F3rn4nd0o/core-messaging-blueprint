import type { ProviderContext, SendMessageRequest, SendMessageResult } from "./domain/types.js";
import { ProviderRegistry } from "./providers/provider-registry.js";

/**
 * Use-case: send message via the appropriate provider for tenant/channel.
 * Credentials are resolved externally (e.g. from DB or secrets); this layer stays pure.
 */
export class MessagingService {
  constructor(private readonly registry: ProviderRegistry) {}

  async send(
    context: ProviderContext,
    request: SendMessageRequest,
    getCredentials: (context: ProviderContext, providerKey: string) => Promise<unknown>
  ): Promise<SendMessageResult> {
    const providerKey = this.registry.resolveKey(context);
    const provider = this.registry.getProvider(providerKey);
    if (!provider) {
      throw new Error(`No provider registered for key: ${providerKey}`);
    }
    if (provider.channel !== request.channel) {
      throw new Error(`Provider ${providerKey} does not support channel ${request.channel}`);
    }
    const credentials = await getCredentials(context, providerKey);
    return provider.send(request, credentials);
  }
}

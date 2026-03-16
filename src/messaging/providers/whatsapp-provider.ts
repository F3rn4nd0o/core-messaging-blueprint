import type { SendMessageRequest, SendMessageResult } from "../domain/types.js";
import { MessagingProvider } from "./messaging-provider.js";

export interface WhatsAppCredentials {
  accessToken: string;
  phoneNumberId: string;
}

/**
 * Example WhatsApp (e.g. Meta Cloud API) provider.
 * In production: call Meta Graph API, handle rate limits, persist outbound message id.
 */
export class WhatsAppProvider extends MessagingProvider {
  readonly channel = "whatsapp" as const;
  readonly providerKey = "whatsapp_cloud";

  async send(request: SendMessageRequest, credentials: unknown): Promise<SendMessageResult> {
    const creds = credentials as WhatsAppCredentials;
    if (!creds?.accessToken || !creds?.phoneNumberId) {
      throw new Error("WhatsAppProvider: missing accessToken or phoneNumberId");
    }
    // Placeholder: real implementation would POST to Meta API.
    // We use a deterministic fake id for demo; production would use response.id from API.
    const externalId = `wa_${Date.now()}_${request.to}`;
    return { externalId, accepted: true };
  }
}

import type { SendMessageRequest, SendMessageResult } from "../domain/types.js";
import { MessagingProvider } from "./messaging-provider.js";

export interface SmsCredentials {
  apiKey: string;
  shortCode?: string;
}

/**
 * Example SMS provider (e.g. MEX10, Twilio). Stateless; credentials per tenant/channel.
 */
export class SmsProvider extends MessagingProvider {
  readonly channel = "sms" as const;
  readonly providerKey = "sms_gateway";

  async send(request: SendMessageRequest, credentials: unknown): Promise<SendMessageResult> {
    const creds = credentials as SmsCredentials;
    if (!creds?.apiKey) {
      throw new Error("SmsProvider: missing apiKey");
    }
    // Placeholder: real implementation would call provider HTTP API.
    const externalId = `sms_${Date.now()}_${request.to}`;
    return { externalId, accepted: true };
  }
}

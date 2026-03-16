import Fastify from "fastify";
import { config } from "./config/index.js";
import { hmacReplayPlugin } from "./webhooks/hmac-replay-plugin.js";
import { ProviderRegistry } from "./messaging/providers/provider-registry.js";
import { WhatsAppProvider } from "./messaging/providers/whatsapp-provider.js";
import { SmsProvider } from "./messaging/providers/sms-provider.js";

export async function buildApp() {
  const app = Fastify({ logger: true });

  // --- Multichannel: register providers and bind tenant/channel (demo) ---
  const registry = new ProviderRegistry();
  registry.register(new WhatsAppProvider());
  registry.register(new SmsProvider());
  registry.bind({ tenantId: "tenant-1", channel: "whatsapp" }, "whatsapp_cloud");
  registry.bind({ tenantId: "tenant-1", channel: "sms" }, "sms_gateway");

  app.decorate("registry", registry);

  // --- Webhook route protected by HMAC + replay (5 min window) ---
  await app.register(
    async (scope) => {
      scope.register(hmacReplayPlugin, {
        secret: config.webhooks.hmacSecret,
        replayWindowSeconds: config.webhooks.replayWindowSeconds,
        // redis: optional - pass Redis client for multi-pod replay protection
      });
      scope.post("/webhook/provider", async (req, reply) => {
        const body = req.body as { event?: string; messageId?: string };
        return reply.code(200).send({ received: true, event: body?.event, messageId: body?.messageId });
      });
    },
    { prefix: "/api" }
  );

  // --- Health ---
  app.get("/health", async (_, reply) => reply.send({ status: "ok" }));

  return app;
}

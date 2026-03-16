# core-messaging-blueprint

Architectural blueprint for a **multichannel messaging and automation platform**: provider abstraction, webhook security (HMAC + replay protection), conversion tracking, and resilient job processing. Demonstrates patterns for high-scale, multi-tenant systems.

## Tech Stack

- **Runtime:** Node.js 20+, TypeScript (ESM)
- **HTTP:** Fastify
- **Queue/Cache:** Redis (BullMQ-ready); used for replay protection at scale

## Directory Structure

```
core-messaging-blueprint/
├── package.json
├── tsconfig.json
├── src/
│   ├── config/
│   │   └── index.ts              # App config (Redis, webhook secret, replay window)
│   ├── messaging/
│   │   ├── domain/
│   │   │   └── types.ts          # Channel, SendMessageRequest, ProviderContext
│   │   ├── providers/
│   │   │   ├── messaging-provider.ts   # Abstract base for all providers
│   │   │   ├── provider-registry.ts    # Resolve provider by tenant/channel
│   │   │   ├── whatsapp-provider.ts    # Example WhatsApp adapter
│   │   │   ├── sms-provider.ts        # Example SMS adapter
│   │   │   └── index.ts
│   │   └── messaging-service.ts   # Use-case: send via resolved provider
│   ├── webhooks/
│   │   ├── hmac-replay-plugin.ts # Fastify plugin: HMAC-SHA256 + 5min replay window
│   │   └── index.ts
│   ├── conversion/               # Conversion API (pixel) — placeholder
│   ├── worker/                   # BullMQ campaign worker — placeholder
│   ├── app.ts
│   └── server.ts
└── deploy/
    └── keda-scaled-object.yaml   # KEDA: scale worker by Redis list length (40 pods max)
```

## Components

### 1. Multichannel Adapter Pattern

- **`MessagingProvider`** (abstract): `channel`, `providerKey`, `send(request, credentials)`.
- **Concrete providers:** `WhatsAppProvider`, `SmsProvider` (stub implementations).
- **`ProviderRegistry`**: registers providers; resolves provider key by `(tenantId, channel, scopeKey)`; supports binding tenant/channel to a provider key. At scale, resolution can be backed by Redis or config service to avoid DB on every send.

### 2. Security & Integrity Middleware

- **`hmacReplayPlugin`** (Fastify): validates `x-webhook-signature` (HMAC-SHA256 of raw body) and `x-webhook-timestamp`. Rejects requests outside a 5-minute window (replay protection). Optional Redis backend for distributed replay detection across pods.
- Route: `POST /api/webhook/provider` (register under the plugin to protect it).

### 3. Event-Driven Conversion Tracking

- Placeholder under `src/conversion/`: Pixel/Conversion API — validate API key and allowed domains, store events for attribution.

### 4. Resilient Job Queue (BullMQ)

- Placeholder under `src/worker/`: campaign worker with retries, delay, and distributed locking to avoid duplicate dispatch.

### 5. Infrastructure (KEDA)

- `deploy/keda-scaled-object.yaml`: scales the messaging worker deployment (1–40 replicas) based on Redis list length (BullMQ queue backlog).

## Run

```bash
pnpm install
pnpm dev
```

- Health: `GET http://localhost:3335/health`
- Webhook: `POST http://localhost:3335/api/webhook/provider` with headers `x-webhook-signature`, `x-webhook-timestamp` and body signed with same secret (HMAC-SHA256 of raw JSON).

## License

MIT.

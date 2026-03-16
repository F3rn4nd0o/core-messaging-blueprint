# Conversion API (Pixel) — Placeholder

Event-driven conversion tracking: validate origin against allowed domains, persist events for attribution.

- `POST /api/conversion` — accept pixel/server events, validate `X-Conversion-Api-Key` and `Origin`/allowed_domains.
- Store in DB or stream to analytics; idempotency by `dedupe_id`.

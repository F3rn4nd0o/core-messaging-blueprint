# Campaign Worker (BullMQ) — Placeholder

- Consume jobs from Redis queue; each job = one message to send.
- Resolve provider via registry (tenant/channel), then call provider.send().
- Use **distributed lock** (e.g. Redlock or job idempotency key) so the same campaign segment is not processed twice under concurrency.
- Retries and delay via BullMQ options; dead-letter for observability.

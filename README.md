# iot-connectivity-platform

Bulk M2M activation lab for dual-profile connectivity. A batch is split into independently idempotent items and processed by a bounded worker pool. Each device can have a primary network and an optional fallback profile.

## Batch semantics

```json
{
  "tenantRef": "tenant-a",
  "items": [
    {
      "requestId": "request-1001",
      "deviceRef": "device-1001",
      "primaryNetwork": "network-alpha",
      "fallbackNetwork": "network-beta"
    }
  ]
}
```

Idempotency is scoped by `tenantRef + requestId`. The same request in another tenant is a different operation. Repeating it in the same tenant returns the original item with `replayed: true`.

The worker tries the primary route first. If it is unavailable and a different fallback is configured, it tries the fallback. `unavailableNetworks` is a deterministic test hook:

```json
{
  "tenantRef": "tenant-a",
  "unavailableNetworks": ["network-alpha"],
  "items": [
    {
      "requestId": "request-1002",
      "deviceRef": "device-1002",
      "primaryNetwork": "network-alpha",
      "fallbackNetwork": "network-beta"
    }
  ]
}
```

The item finishes as `ACTIVE_FALLBACK` and records both attempts.

## Run

```bash
npm install
npm run dev
```

```text
POST /v1/activation-batches
GET  /v1/activation-batches
GET  /v1/activation-batches/:id
```

Use `BATCH_CONCURRENCY` to change the local worker limit. Requests accept at most 500 items.

## Verify

```bash
npm run verify
```

Tests cover fallback, partial batches, tenant-scoped idempotency and duplicate request validation.

## Current limitations

- Batch and item state are in memory.
- Concurrency is bounded inside one process; it is not a distributed worker pool.
- Network adapters are simulated.
- A failed idempotency key cannot be retried with a new policy yet.

The policy boundary is described in [ADR 001](docs/adr/001-provider-neutral-dual-network.md).

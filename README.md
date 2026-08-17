# IoT Connectivity Platform

A multi-tenant connectivity control plane for reliable M2M/IoT activation at scale, including dual-network fallback without coupling business flows to a specific carrier.

## Architecture

```mermaid
flowchart LR
  C[Enterprise client] --> B[Bulk activation API]
  B --> I[Item idempotency]
  I --> W[Bounded worker pool]
  W --> R[Network policy router]
  R --> A[Network Alpha]
  R --> BETA[Network Beta]
  A --> S[Device connectivity state]
  BETA --> S
  S --> O[Batch summary]
```

## Capabilities

- Bulk activation with bounded concurrency
- Per-item idempotency across repeated batches
- Tenant isolation in idempotency keys and inventory
- Provider-neutral routing policy
- Primary and fallback network identities
- Automatic fallback when the primary network is unavailable
- Partial-success batch summaries
- Synthetic scenarios for deterministic tests and demos

## Run locally

```bash
npm install
npm run dev
```

```bash
curl -X POST http://localhost:3005/v1/activation-batches \
  -H "content-type: application/json" \
  -d '{"tenantRef":"tenant-demo","items":[{"requestId":"request-1001","deviceRef":"device-1001","primaryNetwork":"network-alpha","fallbackNetwork":"network-beta"}]}'
```

Add `"unavailableNetworks":["network-alpha"]` to demonstrate automatic fallback.

## Design focus

The API treats dual-network connectivity as a policy, not a separate provider-specific product. This keeps enterprise activation, inventory and service control independent of downstream network contracts.

See [ADR 001](docs/adr/001-provider-neutral-dual-network.md).

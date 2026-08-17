# ADR 001: Model dual-network connectivity as policy

- Status: accepted
- Date: 2026-08-17

## Decision

Each activation declares a primary network and an optional fallback. The worker tries the primary first and may select the fallback only when policy allows it. Domain status records which route became active without exposing provider protocols to clients.

Bulk processing is bounded by a configurable concurrency limit. Idempotency is scoped by tenant and request ID so repeated uploads do not create duplicate device operations.

## Consequences

- Network integrations can evolve independently.
- Dual-network behavior is reusable across enterprise products.
- Batch throughput is controlled instead of creating an unbounded promise fan-out.
- Durable storage and distributed locking are required when scaling beyond one process.

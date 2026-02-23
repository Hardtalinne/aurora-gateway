# ADR-004: RS256 Key Rotation Strategy

## Status

Accepted

## Context

JWT signing keys must be rotated periodically and during incidents, without invalidating valid tokens prematurely.

## Decision

Adopt overlapping key rotation with `kid` versioning and JWKS multi-key publication:
- one active signing key,
- at least one previous verification key retained,
- previous key removed only after max token TTL window has elapsed.

## Consequences

- Positive: supports seamless rotation without immediate token breakage.
- Positive: enables emergency rollover with controlled blast radius.
- Positive: downstream services can verify old and new tokens during transition.
- Trade-off: operational complexity in key lifecycle and retention.
- Trade-off: requires strong governance for key storage and rotation automation.

## Operational Notes

- store private keys in secret manager/HSM-backed system when possible,
- publish only public keys via JWKS endpoint,
- audit all key activation/deactivation events,
- define and test emergency rotation runbook.

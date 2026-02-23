# ADR-003: OAuth2/OIDC Support Alongside Native JWT

## Status

Accepted

## Context

The gateway already supports native credential login and local JWT lifecycle. Product requirements also ask for optional federated login providers.

## Decision

Keep native JWT flows as baseline and add optional OAuth2/OIDC provider integration as an extension.

Design principle:
- external providers authenticate identity,
- gateway issues local access/refresh tokens for internal authorization.

## Consequences

- Positive: preserves existing internal token model and authorization contracts.
- Positive: enables federated login without rewriting downstream services.
- Positive: allows incremental rollout by provider.
- Trade-off: adds complexity (state, PKCE, provider errors, callback handling).
- Trade-off: requires secure provider secret management and redirect controls.

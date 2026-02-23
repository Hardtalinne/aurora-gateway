# ADR-002: Token TTL Strategy

## Status

Accepted

## Context

The gateway needs token lifetimes that balance security (short replay window) and usability (low friction for active sessions).

## Decision

Adopt default TTLs:
- access token: 15 minutes (`ACCESS_TOKEN_TTL_SECONDS=900`)
- refresh token: 7 days (`REFRESH_TOKEN_TTL_SECONDS=604800`)

Enforce refresh-token rotation and access-token revocation by `jti`.

## Consequences

- Positive: short-lived access token reduces exposure window.
- Positive: refresh token preserves user experience without frequent login.
- Positive: rotation and revocation improve response to session compromise.
- Trade-off: additional refresh traffic and server-side token persistence.
- Trade-off: requires clear revocation and dependency availability strategy.

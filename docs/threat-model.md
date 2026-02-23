# Threat Model (STRIDE)

This threat model captures primary risks for aurora-gateway and the controls currently in place.

## Scope

In scope:
- authentication endpoints,
- token issuance/validation/revocation,
- key exposure through JWKS,
- dependency interactions with PostgreSQL and Redis.

Out of scope (current phase):
- OAuth2/OIDC external provider flows,
- inter-service mTLS policy,
- external WAF policy configuration.

## Critical Assets

- User credentials and password hashes
- Access tokens and refresh tokens
- JWT signing private key
- Public keys and key IDs (`kid`)
- User and token persistence in PostgreSQL
- Revocation blocklist in Redis

## Trust Boundaries

- External client -> API gateway
- API gateway -> PostgreSQL
- API gateway -> Redis
- API gateway -> deployment platform (secrets, network, ingress)

## STRIDE Analysis

| Category | Threat Example | Impact | Existing Mitigations | Residual Risk |
|---|---|---|---|---|
| Spoofing | Forged bearer token | Unauthorized access | RS256 verification, JWKS validation, short access TTL | Medium |
| Tampering | JWT payload manipulation in transit | Privilege escalation | Signature verification + HTTPS requirement | Low |
| Repudiation | Actor denies a sensitive auth action | Forensic gaps | Structured logs + correlation ID | Medium |
| Information Disclosure | Error details leak internals | Reconnaissance and exploit chaining | Controlled error responses, no stack traces in production path | Medium |
| Denial of Service | Login/refresh flooding | Auth endpoint saturation | Global and auth-specific rate limiting | Medium |
| Elevation of Privilege | Stolen refresh token reused | Session takeover | Refresh rotation + revoke + access `jti` blocklist | Medium |

## Abuse Cases

### 1) Credential Stuffing on Login

- Attack: high-volume login attempts with leaked credentials.
- Controls: auth rate limiter, generic invalid-credential responses.
- Improvement: IP/device reputation and temporary account lock policy.

### 2) Replay of Revoked Access Token

- Attack: attacker reuses access token after user logout.
- Controls: revoke endpoint stores `jti` in blocklist, validate flow checks blocklist.
- Improvement: distributed blocklist monitoring and alerting.

### 3) Refresh Token Theft

- Attack: exfiltrated refresh token reused from another environment.
- Controls: refresh token rotation and server-side revocation.
- Improvement: bind refresh token to device context (user-agent and IP fingerprint).

### 4) Dependency Outage Impact

- Attack/failure mode: Redis/PostgreSQL outage degrades auth behavior.
- Controls: readiness includes dependency health and returns 503 when needed.
- Improvement: circuit breaker and graceful degraded mode policy per dependency.

## Threat Prioritization

High priority:
- protect signing keys and secret delivery path,
- prevent refresh-token replay at scale,
- protect auth endpoints from sustained abuse.

Medium priority:
- improve forensic depth (audit events),
- improve anomaly detection and alerting.

## Security Monitoring Signals

- Spike in `INVALID_CREDENTIALS` responses
- Spike in `TOKEN_REVOKED` validations
- Rapid increase in 401/429 rates
- Readiness degradation for Redis/PostgreSQL checks

## Planned Risk Reductions

- Implement OAuth2/OIDC with PKCE and strict redirect validation
- Add OpenTelemetry traces and metric alerts for auth routes
- Define and automate key rotation lifecycle with overlap window

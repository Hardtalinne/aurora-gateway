# Security Guide

This document summarizes security controls, current safeguards, and hardening recommendations for aurora-gateway.

## Security Model

The gateway is responsible for:
- authenticating users and services,
- issuing and validating JWTs,
- rotating and revoking refresh tokens,
- exposing public keys through JWKS,
- applying request-level protection and policy controls.

## Authentication and Token Strategy

### JWT Signing

- Algorithm: RS256
- Public key distribution: `GET /.well-known/jwks.json`
- Access token includes `jti` for immediate revocation support

RS256 is used to separate signing (private key) from verification (public key), reducing blast radius for downstream services.

### Access Token

- Default TTL: 900 seconds (`ACCESS_TOKEN_TTL_SECONDS`)
- Intended for short-lived authorization checks
- Revocation: blocklist by `jti` (memory or Redis driver)

### Refresh Token

- Default TTL: 604800 seconds (`REFRESH_TOKEN_TTL_SECONDS`)
- Rotation applied on refresh flow
- Revocation supported by token and by user

## Key Management

Current state:
- active key pair available for RS256 signing and JWKS publication.

Recommended production strategy:
- maintain at least two keys during rotation window (active + previous),
- keep previous public key in JWKS until old tokens expire,
- automate key versioning with `kid` and retention policy.

## API Protection Controls

### Rate Limiting

- Global limiter enabled for all routes
- Dedicated auth limiter enabled for login and refresh endpoints
- Tuned by environment:
  - `RATE_LIMIT_WINDOW_MS`
  - `RATE_LIMIT_MAX_REQUESTS`
  - `AUTH_RATE_LIMIT_MAX_REQUESTS`

### CORS

- Allow-list enforced via `CORS_ORIGINS`
- Unknown origins are denied with explicit error

### HTTP Headers and Transport

- Helmet enabled for secure default headers
- `x-powered-by` disabled
- Compression enabled with safe defaults
- HTTPS termination must be enforced at ingress/reverse proxy in production

### Input Validation and Error Handling

- Environment validated with Zod at boot
- Auth route payloads validated for required fields
- Application errors return controlled messages and status codes
- Stack traces are not exposed outside development behavior

## Session Revocation and Incident Response

- Logout/revoke flow invalidates refresh token and blocklists current access token `jti`
- Token validation checks revocation blocklist before trust
- Readiness endpoint can expose dependency degradation impacting auth flows

## Production Hardening Checklist

- Enforce HTTPS end-to-end (client to edge and edge to app)
- Keep private keys outside source control and outside container image
- Use secret manager for JWT/key and database credentials
- Restrict database and Redis network access
- Set strict CORS origins per environment
- Tune rate limits by traffic profile
- Monitor auth failure spikes and token abuse patterns
- Run dependency audit in CI/CD
- Rotate credentials and signing keys periodically

## Known Gaps and Next Steps

- OAuth2/OIDC provider integration is pending
- OpenTelemetry traces and metrics are pending
- Formal key rotation playbook should be documented in ADR-004 and implemented operationally

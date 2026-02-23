# OAuth2/OIDC Extension Guide

This guide defines how to extend aurora-gateway with OAuth2/OpenID Connect providers.

## Objective

Support optional social/enterprise login providers while preserving existing JWT and refresh-token model.

## Recommended Flow

Use Authorization Code with PKCE:
- secure for public clients,
- avoids token delivery via fragment,
- supports strong anti-CSRF and redirect validation.

## Provider Abstraction

Define a provider port in application layer with responsibilities:
- build authorization URL,
- exchange authorization code for provider tokens,
- fetch normalized user profile (subject/email/name/verified fields).

Suggested normalized profile shape:
- provider
- providerUserId
- email
- emailVerified
- displayName

## Route Contract (implemented)

- `GET /v1/auth/oauth2/:provider`
  - validates provider,
  - generates state + PKCE challenge,
  - redirects to provider authorization URL.

- `GET /v1/auth/oauth2/:provider/callback`
  - validates state and PKCE verifier,
  - exchanges code,
  - resolves or creates local user,
  - issues local access/refresh tokens.

Current implementation references:
- routes: `src/main/routes/auth-routes.ts`
- start flow use case: `src/application/use-cases/start-oauth2-use-case.ts`
- callback use case: `src/application/use-cases/oauth2-callback-use-case.ts`
- integration tests: `test/integration/oauth2-callback.spec.ts`

## Security Requirements

Mandatory:
- strict redirect URI allow-list,
- random state with short TTL,
- PKCE S256 challenge/verifier,
- nonce when ID token is used,
- minimal scopes,
- provider timeout/retry policy,
- no provider token leakage in logs.

Recommended:
- bind OAuth state to browser session context,
- store one-time state in Redis with short expiration,
- audit event for login success/failure by provider.

## Data Model Considerations

Add an identity mapping table/aggregate linking:
- local user ID,
- provider name,
- provider subject ID,
- timestamps.

Ensure uniqueness on (provider, providerUserId).

## Testing Strategy

- unit tests for provider adapter mapping
- unit tests for state/PKCE validation logic
- integration tests for route behavior with mocked provider HTTP responses
- security tests for invalid state, reused state, and invalid redirect

## Rollout Strategy

- start with one provider behind feature flag,
- monitor login error rate and callback latency,
- gradually enable for additional providers,
- document provider-specific operational keys and rotation.

# Architecture Overview

`aurora-gateway` follows Clean Architecture with strict dependency rules:

- `domain` has no framework or infrastructure dependencies.
- `application` depends only on `domain`.
- `infrastructure` implements adapters for `application` ports.
- `main` composes dependencies and exposes delivery mechanisms.

## Layers

- **Domain**: entities and value objects.
- **Application**: use cases, ports, orchestrations.
- **Infrastructure**: HTTP, persistence, cache, OAuth providers, telemetry adapters.
- **Main**: composition root, routes, middlewares, server startup.

## Runtime Flows (planned)

- Auth login/refresh/validate with RS256 JWT and JWKS.
- Optional OAuth2/OIDC provider login.
- Structured logging + traces + metrics.

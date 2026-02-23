# API Versioning and Deprecation Policy

This policy defines how `aurora-gateway` evolves public API contracts without abrupt client breakage.

## Scope

Applies to all externally consumed HTTP endpoints under `/v*`, including:

- authentication routes (`/v1/auth/*`),
- admin routes (`/v1/admin/*`),
- future public route groups.

## Versioning Strategy

### Path-Based Major Versioning

- Major versions are exposed in path prefix (`/v1`, `/v2`, ...).
- Breaking changes are only allowed in a new major version.
- Minor and patch changes must remain backward compatible inside the same major version.

Examples:

- Compatible change: add optional response field in `/v1`.
- Breaking change: remove field, change required parameter, or behavior contract → requires `/v2`.

### Contract Source of Truth

- Runtime OpenAPI endpoint: `GET /openapi.json`
- Versioned static contract: `openapi/openapi.json`
- Contract gate: `npm run test:contract` (must pass before merge)

## Compatibility Rules

Within the same major version, it is forbidden to:

- remove fields from successful responses,
- make optional request fields required,
- change semantic meaning of status codes,
- remove endpoints without deprecation cycle.

Allowed within the same major version:

- additive optional fields,
- new endpoints,
- performance/security improvements preserving contract semantics.

## Deprecation Lifecycle

### Support Window

- Active version (`N`): full support.
- Previous version (`N-1`): maintenance mode with security and critical fixes.
- End-of-life (EOL): no further fixes after announced sunset date.

Default timeline:

1. Deprecation announcement: `T0`
2. Sunset date: `T0 + 180 days`
3. EOL date: `T0 + 210 days`

## Required Communication

When an endpoint/version is deprecated, responses must include:

- `Deprecation: true`
- `Sunset: <RFC 1123 date>`
- `Link: <migration guide URL>; rel="deprecation"`

Additionally:

- update changelog/release notes,
- update OpenAPI description with deprecation metadata,
- publish migration guide before sunset.

## Release and Governance Process

Before shipping a new major API version:

1. create migration guide and announce timeline,
2. publish OpenAPI contract for new version,
3. keep old and new major versions available during overlap window,
4. enforce contract tests in CI,
5. update scorecard priorities and review outcomes.

## Exceptions

Emergency changes (security/compliance) may bypass standard timeline only when:

- approved by platform lead and security owner,
- incident/change record is attached,
- customer communication is issued with mitigation guidance.

## Compliance Checklist

- [ ] Breaking changes isolated to new major version path
- [ ] OpenAPI contract updated and exported
- [ ] Contract gate passing (`npm run test:contract`)
- [ ] Deprecation headers configured (when applicable)
- [ ] Migration communication published

# SLO and Alerting Policy

This document defines service-level objectives (SLOs), error budgets, and alerting rules for aurora-gateway.

## Scope

Applies to production traffic for authentication and token lifecycle routes:

- `POST /v1/auth/login`
- `POST /v1/auth/refresh`
- `GET /v1/auth/validate`
- `GET /v1/auth/me`
- `GET /v1/auth/oauth2/{provider}/callback`

## SLI Definitions

### Availability SLI

- Formula: `1 - (5xx responses / total responses)`
- Window: rolling 30 days
- Scope: all authenticated API routes under `/v1/auth/*`

### Latency SLI

- Formula: p95 and p99 of request duration
- Window: rolling 30 days and rolling 1 hour (operational)
- Scope: auth routes listed above

### Correctness SLI (Auth Flow)

- Formula: successful login and refresh responses / total login and refresh attempts
- Status classes considered successful: 2xx
- Window: rolling 7 days

## SLO Targets

| SLO | Target | Window | Error Budget |
|---|---|---|---|
| Availability (auth API) | >= 99.90% | 30 days | 43m 49s/month |
| Latency p95 (login/refresh) | <= 300 ms | 30 days | N/A (performance objective) |
| Latency p99 (login/refresh) | <= 700 ms | 30 days | N/A (performance objective) |
| Correctness (login+refresh success rate) | >= 99.50% | 7 days | 0.50% |

## Alert Rules

### [AL-001] Auth 5xx spike

- Condition: `5xx rate > 2%` for 10 minutes on `/v1/auth/*`
- Severity: Critical
- Owner: Platform On-Call
- Action: trigger incident process immediately

### [AL-002] Login p99 latency degradation

- Condition: p99 `POST /v1/auth/login` > 900 ms for 15 minutes
- Severity: High
- Owner: API On-Call
- Action: investigate dependency saturation and rate-limiting behavior

### [AL-003] Refresh failure anomaly

- Condition: `401` on `POST /v1/auth/refresh` > 15% for 15 minutes
- Severity: High
- Owner: Auth Owner
- Action: inspect token revocation, fingerprint mismatch, and persistence health

### [AL-004] Readiness failures

- Condition: `/ready` returns `503` for 3 consecutive checks
- Severity: Critical
- Owner: Platform On-Call
- Action: open incident and apply degradation playbook

### [AL-005] OAuth2 callback conflict/error increase

- Condition: OAuth2 callback non-2xx > 5% for 15 minutes
- Severity: Medium
- Owner: Auth Owner
- Action: inspect provider availability, state validation, and identity linkage conflicts

### [AL-006] Refresh fingerprint mismatch anomaly

- Condition: `INVALID_REFRESH_TOKEN_FINGERPRINT` > 5% de `POST /v1/auth/refresh` por 15 minutos
- Severity: High
- Owner: Auth Owner
- Action: investigar possível replay/sequestro de refresh token e padrões de origem (IP/User-Agent)

### [AL-007] OAuth2 identity conflict anomaly

- Condition: `OAUTH2_IDENTITY_CONFLICT` > 2% no callback OAuth2 por 15 minutos
- Severity: Medium
- Owner: Auth Owner
- Action: investigar conflitos de vínculo de identidade por provider e impacto em usuários

## Error Budget Policy

When monthly availability error budget burn exceeds:

- 25%: freeze non-essential production changes for auth surfaces.
- 50%: require reliability approval for any new auth feature deployment.
- 75%: incident review with corrective action plan within 2 business days.
- 100%: stop feature releases affecting auth path until stability recovery.

## Dashboards (Minimum)

- Request rate by route and status class
- p95/p99 latency by auth endpoint
- 401/429/5xx breakdown by route
- readiness status over time (app/persistence/cache)
- OAuth2 callback success vs conflict/error rates

Implementation assets are versioned in:

- `observability/prometheus/aurora-auth-alerts.rules.yml`
- `observability/grafana/aurora-auth-overview.dashboard.json`
- setup guide: `docs/monitoring-provider-setup.md`

## Operational Notes

- Keep SLO computation and alert labels consistent with route naming in OpenAPI.
- Review thresholds monthly and after any major architecture change.
- Correlate all incidents with `x-correlation-id` from logs and traces.

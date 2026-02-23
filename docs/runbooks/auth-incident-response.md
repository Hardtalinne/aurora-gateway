# Runbook: Auth Incident Response

This runbook defines the response flow for authentication incidents in aurora-gateway.

## When to Trigger

Trigger this runbook when any of the following happens:

- sustained auth 5xx rate above threshold,
- `/ready` failures in production,
- login/refresh latency breach (p99),
- unusual spikes in 401/429,
- OAuth2 callback failure/conflict anomalies.

Mapped alert IDs:

- `AL-001` Auth 5xx spike
- `AL-002` Login p99 latency degradation
- `AL-003` Refresh 401 anomaly
- `AL-004` Readiness failures
- `AL-005` OAuth2 callback error increase

## Roles

- Incident Commander (IC): coordinates response and communication
- On-Call Engineer: executes diagnosis and mitigation
- Auth Owner: validates business impact and auth-specific decisions
- Scribe: logs timeline, actions, and decisions

## Immediate Actions (First 10 Minutes)

1. Create incident channel and assign IC.
2. Confirm scope:
   - impacted routes,
   - error rates,
   - latency impact,
   - affected tenants/users.
3. Capture sample `x-correlation-id` values from failing requests.
4. Validate platform health:
   - `GET /health`
   - `GET /ready`
5. Check dependency status (PostgreSQL/Redis) and recent deploy history.
6. Confirm monitoring signals in provider assets:
   - `observability/prometheus/aurora-auth-alerts.rules.yml`
   - `observability/grafana/aurora-auth-overview.dashboard.json`

## Diagnosis Checklist

### API Layer

- Inspect auth route logs filtered by status (`401`, `429`, `5xx`).
- Validate if failures are concentrated on one route (`login`, `refresh`, `oauth2 callback`).
- Compare current p95/p99 against baseline.

### Token Lifecycle

- Check refresh token revocation/fingerprint mismatch trends.
- Check access token revocation blocklist behavior.
- Validate JWKS key availability and `kid` consistency.

### OAuth2 Flow

- Check callback error codes:
  - `INVALID_OAUTH2_STATE`
  - `OAUTH2_IDENTITY_CONFLICT`
  - provider unavailable errors
- Verify provider credentials and callback base URL settings.

### Dependencies

- PostgreSQL latency, saturation, connection errors.
- Redis health and timeouts for blocklist/state store.

## Mitigation Playbook

Choose the least risky mitigation first:

1. Scale app replicas (if saturation confirmed).
2. Reduce non-critical traffic (temporary rate-limit tightening).
3. Fallback from external dependency where supported.
4. Rollback last deployment if regression suspected.
5. Temporarily disable affected optional flow (for example OAuth2 provider) if it isolates impact.

## Communication Template

- **Status:** Investigating / Mitigating / Monitoring / Resolved
- **Impact:** % failed auth requests, affected endpoints, user-facing symptoms
- **Scope:** regions/environments affected
- **ETA:** next update time (max 15 min cadence during active incident)

## Recovery Validation

Before declaring resolved:

- 5xx and latency alerts are back below threshold for at least 30 minutes.
- `/ready` stable with all required checks up.
- login and refresh success rates recovered.
- OAuth2 callback success rate normalized (if applicable).

## Post-Incident

Within 2 business days:

1. Publish incident report with timeline and root cause.
2. Register corrective actions with owner and due date.
3. Update SLO/alert thresholds or runbook steps if needed.
4. Add regression tests/monitors for the identified failure mode.

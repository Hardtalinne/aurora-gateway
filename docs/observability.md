# Observability Guide

This document describes logging, health monitoring, and telemetry strategy in use for aurora-gateway.

## Goals

- fast detection of auth degradation,
- reliable request tracing for incident response,
- measurable API performance for capacity planning.

## Current Capabilities

### Structured Logging

- HTTP logging is enabled through pino-http
- logs include request/response metadata
- each request includes correlation ID (`x-correlation-id`), generated when absent

### Health Endpoints

- `GET /health`: liveness status
- `GET /ready`: readiness with dependency checks
  - app check
  - persistence check (memory/prisma)
  - cache check (memory/redis)

Readiness returns 503 when required dependencies are down.

### Metrics Endpoint

- `GET /metrics` exposed when `METRICS_ENABLED=true`
- default runtime/process metrics via `prom-client`
- custom HTTP metrics include:
  - `${METRICS_PREFIX}http_requests_total`
  - `${METRICS_PREFIX}http_request_duration_seconds`

### OpenTelemetry Traces

- telemetry bootstrap controlled by `OTEL_ENABLED`
- OTLP HTTP exporter configurable via `OTEL_EXPORTER_OTLP_ENDPOINT`
- auto-instrumentation enabled through OpenTelemetry Node SDK

## Operational Logging Practices

Recommended fields to preserve in log ingestion:
- timestamp
- level
- method
- route/url
- status code
- response time
- correlation ID
- error code/message (when applicable)

Recommended dashboards:
- request rate by route
- 4xx/5xx ratio per route
- p95/p99 latency for auth endpoints
- rate-limit hit trends (429)

## Alerting Baseline

Create alerts for:
- sustained 5xx over baseline
- unusual 401 spikes on validate/me routes
- unusual 429 spikes on login/refresh routes
- readiness failures over rolling window

Formal definitions for SLO targets and alert rules are documented in `docs/slo-alerting.md`.
Incident response procedure is documented in `docs/runbooks/auth-incident-response.md`.
Provider setup and versioned monitoring assets are documented in `docs/monitoring-provider-setup.md`.

## Telemetry Expansion Opportunities

Current baseline is active (logs + metrics + traces).
Recommended next improvements:
- route-focused SLO dashboards by auth flow,
- explicit alerts for OAuth2 conflict/error families,
- deeper dependency spans for critical persistence paths.

Suggested initial metrics:
- `http_server_requests_total` by route/status
- `http_server_request_duration_ms` histogram
- `auth_login_failures_total`
- `auth_token_revocations_total`
- `auth_token_validation_failures_total`

## Correlation Workflow

For incident triage:
1. capture correlation ID from client or response header,
2. query logs by correlation ID,
3. inspect route timeline and status transitions,
4. correlate with dependency readiness and auth error trends.

## Next Steps

- document standard log schema and retention policy,
- review SLO thresholds monthly based on observed production behavior.

# Monitoring Provider Setup (Prometheus + Grafana)

This guide materializes the alerting baseline into provider-ready assets.

## Versioned Assets

- Prometheus alert rules: `observability/prometheus/aurora-auth-alerts.rules.yml`
- Grafana dashboard: `observability/grafana/aurora-auth-overview.dashboard.json`

## Prometheus Rule Registration

Automação disponível:

- `npm run monitoring:validate` valida sintaxe das regras em `observability/prometheus/*.yml`;
- `npm run monitoring:deploy` inclui validação, publicação e geração de evidência versionada.

Fluxo mínimo no deploy:

1. executar `npm run monitoring:validate`;
2. aplicar regras no Prometheus provider;
3. registrar release em `observability/releases/<environment>/<version>/manifest.json`.

## Grafana Dashboard Import

Publicação automatizada:

1. configurar `GRAFANA_URL` e `GRAFANA_TOKEN` no ambiente de deploy;
2. opcionalmente definir `GRAFANA_FOLDER_UID`;
3. executar `npm run monitoring:publish:grafana`.

No CI (`.github/workflows/ci.yml`), a publicação é executada no branch `main` pelo job `monitoring-deploy`.

## Alert IDs Mapping

- `AL-001` Auth 5xx spike
- `AL-002` Login p99 latency degradation
- `AL-003` Refresh 401 anomaly
- `AL-004` Readiness failures
- `AL-005` OAuth2 callback error increase
- `AL-006` Refresh fingerprint mismatch anomaly
- `AL-007` OAuth2 identity conflict anomaly

## Notes

- Metrics assume default prefix `aurora_gateway_`.
- If `METRICS_PREFIX` changes, update expressions in rules and dashboard accordingly.
- Review thresholds monthly with SLO policy (`docs/slo-alerting.md`).

## Applied Version Evidence by Environment

Each deploy writes a versioned evidence package to:

- `observability/releases/<environment>/<version>/`

The `manifest.json` includes:

- applied environment,
- deployed version,
- timestamp and commit,
- list of monitoring files with SHA-256 checksum.

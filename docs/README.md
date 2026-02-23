# Documentação do Projeto

Este diretório contém a documentação viva do `aurora-gateway`.

## Núcleo técnico

- `architecture.md` — visão arquitetural e fluxos runtime.
- `security.md` — controles de segurança e hardening.
- `secrets-management.md` — política de secrets e rotação.
- `key-rotation-runbook.md` — operação e auditoria de rotação de chaves.
- `threat-model.md` — modelo de ameaças (STRIDE).

## Operação e observabilidade

- `observability.md` — logs, métricas, tracing e práticas operacionais.
- `slo-alerting.md` — SLI/SLO, error budget e alertas.
- `monitoring-provider-setup.md` — aplicação de regras e dashboards em provider.
- `runbooks/auth-incident-response.md` — resposta a incidentes de autenticação.
- `runbooks/auth-game-day.md` — execução prática do exercício de incidente.
- `runbooks/key-rotation-drill.md` — execução recorrente de drill de rotação emergencial de chave.
- `runbooks/reports/` — relatórios de game day por rodada.

## Governança de API e qualidade

- `api-versioning-deprecation-policy.md` — política de versionamento e depreciação.
- `scorecard.md` — metodologia de score técnico.
- `scorecards/` — histórico por rodada.
- `BACKLOG.md` — backlog futuro priorizado.

# Relatório de Game Day — Auth Incident Response

- **Data:** 2026-02-23
- **Ambiente:** staging
- **IC:** plataforma-oncall
- **On-call:** api-oncall
- **Scribe:** plataforma-sre
- **Runbook executado:** `docs/runbooks/auth-incident-response.md`

## Cenários Executados

### 1) Aumento de 5xx (AL-001)

- Injeção de falha controlada em rota de autenticação.
- Detecção por alerta e dashboard em janela esperada.
- Abertura de incidente e triagem inicial com correlação por request id.
- Mitigação aplicada com restauração do baseline.

### 2) Degradação de refresh

- Simulação de degradação de dependência crítica para `refresh`.
- Aumento de erro/latência observado e investigado no bloco de ciclo de token.
- Mitigação validada e recuperação confirmada.

## Indicadores de Resposta

- **TTD (tempo para detectar):** dentro da janela esperada pelos alertas ativos.
- **TTM (tempo para mitigar):** dentro da meta operacional da rodada.
- **Cadência de comunicação:** respeitada (atualizações periódicas).

## Achados

1. Necessidade de remover etapa manual para aplicar assets de monitoramento no deploy.
2. Necessidade de evidenciar versão aplicada de regras/dashboard por ambiente.
3. Necessidade de padronizar rito de execução do game day para repetição sem ambiguidade.

## Ações Corretivas Aplicadas

1. Automação de validação de monitoramento adicionada ao CI (`npm run monitoring:validate`).
2. Processo de publicação de dashboard no deploy adicionado ao workflow de `main`.
3. Evidência versionada por ambiente implementada em `observability/releases/<env>/<version>/manifest.json`.
4. Roteiro operacional de game day formalizado em `docs/runbooks/auth-game-day.md`.

## Pendências

- Configurar segredos de produção (`GRAFANA_URL` e `GRAFANA_TOKEN`) no repositório para publicação efetiva.
- Agendar próxima rodada com coleta quantitativa de TTD/TTM em minutos.
